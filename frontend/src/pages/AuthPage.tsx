import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '../components/BrandMark';
import { GlassNavbar } from '../components/GlassNavbar';
import { authApi, persistAuthSession } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../components/ToastProvider';
import { getSafeRedirectPath } from '../components/ProtectedRoute';
import { mountGoogleSignInButton } from '../lib/googleGsi';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

interface AuthPageProps {
  mode: 'login' | 'register' | 'verify-email' | 'forgot' | 'forgot-otp' | 'reset';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const { t, i18n } = useTranslation();
  const { resolvedTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshAuth } = useAuth();
  const toast = useToast();
  const redirectTarget = getSafeRedirectPath(
    (location.state as { from?: string } | null)?.from,
    '/app'
  );
  const [searchParams] = useSearchParams();
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const showcaseRef = useRef<HTMLDivElement>(null);
  const formPanelRef = useRef<HTMLDivElement>(null);
  const formBodyRef = useRef<HTMLDivElement>(null);
  const wavePathRef = useRef<SVGPathElement>(null);
  const wavePathSoftRef = useRef<SVGPathElement>(null);
  const liquidVeilRef = useRef<HTMLDivElement>(null);
  const bannerImgRef = useRef<HTMLImageElement>(null);
  const prevIsFormLeftRef = useRef<boolean | null>(null);
  const prevModeRef = useRef(mode);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => searchParams.get('email') || '');
  const [verifiedResetOtp, setVerifiedResetOtp] = useState(() => searchParams.get('otp') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [registerStep, setRegisterStep] = useState<'form' | 'otp'>('form');

  const [rememberMe, setRememberMe] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [googleClientId, setGoogleClientId] = useState<string>(
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || ''
  );

  const rememberMeRef = useRef(rememberMe);
  rememberMeRef.current = rememberMe;

  const isLogin = mode === 'login';
  const isRegister = mode === 'register';
  const isRegisterOtp = isRegister && registerStep === 'otp';
  const isVerifyStandalone = mode === 'verify-email';
  const isForgot = mode === 'forgot';
  const isForgotOtp = mode === 'forgot-otp';
  const isReset = mode === 'reset';

  const showOtpBoxes = isRegisterOtp || isVerifyStandalone || isForgotOtp;

  // Reset alerts & sensitive fields whenever switching between auth routes
  useEffect(() => {
    setError(null);
    setSuccess(null);
    setPassword('');
    setConfirmPassword('');
    setOtpDigits(['', '', '', '', '', '']);
    setRegisterStep('form');
    setShowPassword(false);
    setShowConfirmPassword(false);
    const paramEmail = searchParams.get('email');
    const paramOtp = searchParams.get('otp');
    if (paramEmail) setEmail(paramEmail);
    if (paramOtp) setVerifiedResetOtp(paramOtp);
    if (mode === 'verify-email' || mode === 'forgot-otp') {
      setResendCooldown(60);
    }
  }, [mode, searchParams]);

  // Countdown timer for resending OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  // Fetch public auth config (Google Client ID) from Backend
  useEffect(() => {
    let active = true;
    authApi
      .getConfig()
      .then((cfg) => {
        if (active && cfg.googleClientId) {
          setGoogleClientId(cfg.googleClientId);
        }
      })
      .catch(() => {
        // Fallback to VITE_GOOGLE_CLIENT_ID
      });
    return () => {
      active = false;
    };
  }, []);

  // Load Google Identity Services SDK & render official Google Sign-In button
  useEffect(() => {
    const container = googleBtnRef.current;
    if ((!isLogin && !(isRegister && registerStep === 'form')) || !googleClientId || !container) {
      return;
    }

    return mountGoogleSignInButton(
      container,
      googleClientId,
      async (credential) => {
        setError(null);
        setSubmitting(true);
        try {
          const authRes = await authApi.googleLogin({
            idToken: credential,
            rememberMe: rememberMeRef.current,
          });
          persistAuthSession(authRes, rememberMeRef.current);
          await refreshAuth();
          toast.push('success', t('auth.loginSuccessToast'));
          navigate(redirectTarget, { replace: true });
        } catch (err) {
          setError(
            err instanceof Error && err.message !== 'Failed to fetch'
              ? err.message
              : t('auth.errorNetwork')
          );
        } finally {
          setSubmitting(false);
        }
      },
      {
        theme: resolvedTheme === 'dark' ? 'filled_black' : 'outline',
        size: 'large',
        width: 340,
        shape: 'pill',
        locale: i18n.language,
        text: isRegister ? 'signup_with' : 'continue_with',
      }
    );
  }, [googleClientId, isLogin, isRegister, registerStep, resolvedTheme, i18n.language, navigate, redirectTarget, refreshAuth, t, toast]);

  const handleOtpChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, '');
    if (!cleaned) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split('');
      setOtpDigits((prev) => {
        const next = [...prev];
        pasted.forEach((d, i) => {
          if (index + i < 6) next[index + i] = d;
        });
        return next;
      });
      otpRefs.current[Math.min(5, index + pasted.length)]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || !email.includes('@')) return;
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      if (isRegisterOtp || isVerifyStandalone) {
        await authApi.resendVerification({ email: email.trim() });
      } else if (isForgotOtp) {
        await authApi.forgotPassword({ email: email.trim() });
      }
      setResendCooldown(60);
      setSuccess(t('auth.forgotSuccess'));
    } catch (err) {
      setError(
        err instanceof Error && err.message !== 'Failed to fetch'
          ? err.message
          : t('auth.errorNetwork')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const passwordScore = (() => {
    if (!password) return 0;
    let s = 0;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) s++;
    if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) s++;
    return s;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // 1. Register Step B (Inline OTP) or standalone /verify-email
    if (isRegisterOtp || isVerifyStandalone) {
      const otp = otpDigits.join('');
      if (!email.includes('@')) {
        setError(t('auth.validation.emailRequired'));
        return;
      }
      if (otp.length !== 6) {
        setError(t('auth.otpRequired'));
        return;
      }
      setSubmitting(true);
      try {
        await authApi.verifyEmail({ email: email.trim(), otp });
        setSuccess(t('auth.verifySuccess'));
        toast.push('success', t('auth.verifySuccess'));
        setTimeout(() => navigate('/login'), 1000);
      } catch (err) {
        setError(
          err instanceof Error && err.message !== 'Failed to fetch'
            ? err.message
            : t('auth.errorNetwork')
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // 2. Register Step A -> Stay on /register & open inline OTP step
    if (isRegister) {
      if (!fullName.trim()) {
        setError(t('auth.validation.fullNameRequired'));
        return;
      }
      if (!email.includes('@')) {
        setError(t('auth.validation.emailRequired'));
        return;
      }
      if (password.length < 8) {
        setError(t('auth.validation.passwordRequired'));
        return;
      }
      if (password !== confirmPassword) {
        setError(t('auth.passwordMismatch'));
        return;
      }
      if (!agreeTerms) {
        setError(t('auth.agreeTermsRequired'));
        return;
      }
      setSubmitting(true);
      try {
        await authApi.register({ fullName: fullName.trim(), email: email.trim(), password });
        setOtpDigits(['', '', '', '', '', '']);
        setResendCooldown(60);
        setRegisterStep('otp');
        setSuccess(t('auth.registerSuccess'));
        toast.push('success', t('auth.registerSuccess'));
        setTimeout(() => otpRefs.current[0]?.focus(), 100);
      } catch (err) {
        setError(
          err instanceof Error && err.message !== 'Failed to fetch'
            ? err.message
            : t('auth.errorNetwork')
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // 3. Forgot Password Step 1 -> Separate OTP page
    if (isForgot) {
      if (!email.includes('@')) {
        setError(t('auth.validation.emailRequired'));
        return;
      }
      setSubmitting(true);
      try {
        await authApi.forgotPassword({ email: email.trim() });
        navigate(`/forgot-password/verify-otp?email=${encodeURIComponent(email.trim())}`);
      } catch (err) {
        setError(
          err instanceof Error && err.message !== 'Failed to fetch'
            ? err.message
            : t('auth.errorNetwork')
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // 4. Forgot Password Step 2 (Dedicated OTP verification page) -> Separate Reset Password page
    if (isForgotOtp) {
      const otp = otpDigits.join('');
      if (!email.includes('@')) {
        setError(t('auth.validation.emailRequired'));
        return;
      }
      if (otp.length !== 6) {
        setError(t('auth.otpRequired'));
        return;
      }
      setSubmitting(true);
      try {
        await authApi.verifyResetOtp({ email: email.trim(), otp });
        navigate(
          `/reset-password?email=${encodeURIComponent(email.trim())}&otp=${encodeURIComponent(otp)}`
        );
      } catch (err) {
        setError(
          err instanceof Error && err.message !== 'Failed to fetch'
            ? err.message
            : t('auth.errorNetwork')
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // 5. Forgot Password Step 3 (Dedicated Set New Password page)
    if (isReset) {
      if (!email.includes('@') || verifiedResetOtp.length !== 6) {
        navigate('/forgot-password');
        return;
      }
      if (password.length < 8) {
        setError(t('auth.validation.passwordRequired'));
        return;
      }
      if (password !== confirmPassword) {
        setError(t('auth.passwordMismatch'));
        return;
      }
      setSubmitting(true);
      try {
        await authApi.resetPassword({
          email: email.trim(),
          otp: verifiedResetOtp,
          newPassword: password,
        });
        setSuccess(t('auth.resetSuccess'));
        toast.push('success', t('auth.resetSuccess'));
        setTimeout(() => navigate('/login'), 1000);
      } catch (err) {
        setError(
          err instanceof Error && err.message !== 'Failed to fetch'
            ? err.message
            : t('auth.errorNetwork')
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // 6. Login
    if (!email.includes('@')) {
      setError(t('auth.validation.emailRequired'));
      return;
    }
    if (password.length < 8) {
      setError(t('auth.validation.passwordRequired'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.login({
        email: email.trim(),
        password,
        rememberMe,
      });
      persistAuthSession(res, rememberMe);
      await refreshAuth();
      toast.push('success', t('auth.loginSuccessToast'));
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error && err.message !== 'Failed to fetch'
          ? err.message
          : t('auth.errorNetwork')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const authBannerSrc =
    isRegister || isVerifyStandalone
      ? '/images/auth/register-family.webp'
      : isForgot || isForgotOtp || isReset
        ? '/images/auth/forgot-keepsake.webp'
        : '/images/auth/login-home.webp';

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-white/15 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-800';

  const passwordInputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-white/15 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-800';

  const primaryBtnClass =
    'w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:shadow-indigo-500/20 dark:hover:bg-indigo-400';

  const pageTitle = isRegisterOtp || isVerifyStandalone
    ? t('auth.verifyEmailTitle')
    : isRegister
      ? t('auth.registerTitle')
      : isForgotOtp
        ? t('auth.verifyResetOtpTitle')
        : isForgot
          ? t('auth.forgotTitle')
          : isReset
            ? t('auth.resetTitle')
            : t('auth.loginTitle');

  const pageSubtitle = isRegisterOtp || isVerifyStandalone
    ? t('auth.verifyEmailSubtitle')
    : isRegister
      ? t('auth.registerSubtitle')
      : isForgotOtp
        ? t('auth.verifyResetOtpSubtitle')
        : isForgot
          ? t('auth.forgotSubtitle')
          : isReset
            ? t('auth.resetSubtitle')
            : t('auth.loginSubtitle');

  const submitLabel = isRegisterOtp || isVerifyStandalone
    ? t('auth.verifySubmit')
    : isRegister
      ? t('auth.submitRegister')
      : isForgotOtp
        ? t('auth.verifyResetOtpSubmit')
        : isForgot
          ? t('auth.forgotSubmit')
          : isReset
            ? t('auth.resetSubmit')
            : t('auth.submitLogin');

  const isFormLeft = isLogin;

  const handleSmoothSwitch = (targetPath: string) => {
    navigate(targetPath);
  };

  // Organic Liquid / Wave morphing transition between Login (Form Left / Showcase Right) & Register (Showcase Left / Form Right)
  useLayoutEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
    const prevLeft = prevIsFormLeftRef.current;
    const sideSwapped = prevLeft !== null && prevLeft !== isFormLeft;
    prevIsFormLeftRef.current = isFormLeft;

    const buildWaveD = (c1x: number, c2x: number) =>
      `M 0 0 L 58 0 C ${c1x} 240, ${c2x} 560, 58 800 L 0 800 Z`;

    if (wavePathRef.current) {
      wavePathRef.current.setAttribute('d', buildWaveD(92, 26));
    }
    if (wavePathSoftRef.current) {
      wavePathSoftRef.current.setAttribute('d', buildWaveD(104, 18));
    }

    if (prefersReduced) {
      prevModeRef.current = mode;
      return;
    }

    const ctx = gsap.context(() => {
      const waveState = { c1: 92, c2: 26, s1: 104, s2: 18 };
      const applyWave = () => {
        wavePathRef.current?.setAttribute('d', buildWaveD(waveState.c1, waveState.c2));
        wavePathSoftRef.current?.setAttribute('d', buildWaveD(waveState.s1, waveState.s2));
      };

      const startIdleWave = () => {
        gsap.to(waveState, {
          c1: 82,
          c2: 36,
          s1: 94,
          s2: 28,
          duration: 3.6,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          onUpdate: applyWave,
        });
      };

      if (sideSwapped && isDesktop && showcaseRef.current && formPanelRef.current) {
        const fromShowcaseX = isFormLeft ? -105 : 105;
        const fromFormX = isFormLeft ? 85 : -85;

        const tl = gsap.timeline({ onComplete: startIdleWave });

        // Silky GPU-composited glide (force3D: true, expo.inOut)
        tl.fromTo(
          showcaseRef.current,
          { xPercent: fromShowcaseX, force3D: true },
          { xPercent: 0, duration: 0.78, ease: 'expo.inOut', force3D: true, clearProps: 'transform' },
          0
        );

        tl.fromTo(
          formPanelRef.current,
          { xPercent: fromFormX, opacity: 0.25, force3D: true },
          { xPercent: 0, opacity: 1, duration: 0.74, ease: 'power4.out', force3D: true, clearProps: 'transform,opacity' },
          0.06
        );

        // Smooth liquid wave billow -> gentle organic settle (no jarring bounce)
        tl.to(
          waveState,
          {
            c1: isFormLeft ? 136 : 6,
            c2: isFormLeft ? 8 : 136,
            s1: isFormLeft ? 142 : 2,
            s2: isFormLeft ? 2 : 142,
            duration: 0.34,
            ease: 'sine.inOut',
            onUpdate: applyWave,
          },
          0
        ).to(
          waveState,
          {
            c1: 92,
            c2: 26,
            s1: 104,
            s2: 18,
            duration: 0.56,
            ease: 'power3.out',
            onUpdate: applyWave,
          },
          0.32
        );

        // Pure GPU-composited luminous wave sheen (no backdrop-filter repaint jank)
        if (liquidVeilRef.current) {
          tl.fromTo(
            liquidVeilRef.current,
            { xPercent: isFormLeft ? -110 : 110, opacity: 0.85, force3D: true },
            { xPercent: isFormLeft ? 110 : -110, opacity: 0, duration: 0.82, ease: 'power3.inOut', force3D: true },
            0
          );
        }

        if (bannerImgRef.current) {
          tl.fromTo(
            bannerImgRef.current,
            { scale: 1.08, opacity: 0.7, force3D: true },
            { scale: 1, opacity: 1, duration: 0.68, ease: 'power3.out', force3D: true, clearProps: 'transform,opacity' },
            0.12
          );
        }

        if (formBodyRef.current) {
          const items = formBodyRef.current.querySelectorAll('h1, p, form > div, form > label, form > button');
          tl.fromTo(
            items,
            { opacity: 0, y: 10, force3D: true },
            { opacity: 1, y: 0, duration: 0.44, stagger: 0.03, ease: 'power2.out', force3D: true, clearProps: 'transform,opacity' },
            0.22
          );
        }
      } else {
        if (prevModeRef.current !== mode && formBodyRef.current) {
          gsap.fromTo(
            formBodyRef.current,
            { opacity: 0, y: 10, force3D: true },
            { opacity: 1, y: 0, duration: 0.38, ease: 'power2.out', force3D: true, clearProps: 'transform,opacity' }
          );
        }
        startIdleWave();
      }
    }, stageRef.current ?? undefined);

    prevModeRef.current = mode;
    return () => ctx.revert();
  }, [mode, isFormLeft]);

  return (
    <div className="app-glass-canvas min-h-screen text-slate-900 dark:text-slate-100">
      <GlassNavbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Unified Liquid Wave Split Stage */}
        <div
          ref={stageRef}
          className="app-glass-card relative overflow-hidden rounded-[2rem] lg:flex lg:min-h-[650px]"
        >
          {/* Sweeping Luminous Liquid Wave Sheen (GPU-only, zero backdrop repaint jank) */}
          <div
            ref={liquidVeilRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-30 w-full opacity-0 will-change-transform"
            style={{
              background:
                'linear-gradient(105deg, transparent 18%, rgba(99,102,241,0.18) 46%, rgba(16,185,129,0.15) 60%, transparent 84%)',
            }}
          />

          {/* Brand Showcase Panel with Organic Liquid Wave Edge (Right on Login, Left on Register) */}
          <div
            ref={showcaseRef}
            className={`relative z-20 hidden shrink-0 lg:flex lg:w-[46%] lg:flex-col lg:justify-between ${
              isFormLeft ? 'lg:order-2' : 'lg:order-1'
            }`}
          >
            {/* Ambient Liquid Gradient Surface */}
            <div className="relative flex h-full flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-emerald-50/80 p-8 text-slate-900 lg:p-10 dark:from-[#121830] dark:via-[#141a2e] dark:to-[#0d1824] dark:text-white">
              {/* Soft drifting ambient blobs */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-500/20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/15"
              />

              <div className="relative z-10">
                <div className="flex items-center gap-2.5">
                  <BrandMark className="h-9 w-9" />
                  <span className="text-base font-bold text-slate-950 dark:text-white">
                    {t('brand.name')}
                  </span>
                </div>

                <h2 className="mt-6 text-2xl font-extrabold leading-snug tracking-tight text-slate-950 dark:text-white">
                  {t('hero.titleLine1')} {t('hero.titleLine2')}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t('hero.subtitle')}
                </p>

                <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 shadow-md dark:border-white/10">
                  <img
                    ref={bannerImgRef}
                    src={authBannerSrc}
                    alt={pageTitle}
                    className="h-48 w-full object-cover object-center"
                  />
                </div>
              </div>

              <div className="relative z-10 mt-6 space-y-3 border-t border-slate-200/80 pt-5 text-xs font-medium text-slate-700 dark:border-white/10 dark:text-slate-300">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <span>{t('whyChoose.points.1.title')}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Lock className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{t('whyChoose.points.0.title')}</span>
                </div>
              </div>
            </div>

            {/* Organic Liquid Wave SVG Edge facing the Form panel */}
            <svg
              aria-hidden="true"
              viewBox="0 0 120 800"
              preserveAspectRatio="none"
              className={`pointer-events-none absolute inset-y-0 z-20 h-full w-16 ${
                isFormLeft ? '-left-8 rotate-180' : '-right-8'
              }`}
            >
              <path
                ref={wavePathSoftRef}
                d="M 0 0 L 58 0 C 104 240, 18 560, 58 800 L 0 800 Z"
                className="fill-indigo-500/15 dark:fill-indigo-400/15"
              />
              <path
                ref={wavePathRef}
                d="M 0 0 L 58 0 C 92 240, 26 560, 58 800 L 0 800 Z"
                className="fill-indigo-50/95 dark:fill-[#141a2e]"
              />
            </svg>
          </div>

          {/* Form Panel (Left on Login, Right on Register) */}
          <div
            ref={formPanelRef}
            className={`relative z-10 flex w-full items-center justify-center p-7 sm:p-10 lg:w-[54%] ${
              isFormLeft ? 'lg:order-1 lg:pr-14' : 'lg:order-2 lg:pl-14'
            }`}
          >
            <div ref={formBodyRef} className="w-full max-w-md">
            <div className="flex items-center gap-2.5 lg:hidden">
              <BrandMark className="h-8 w-8" />
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {t('brand.name')}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-950 lg:mt-0 dark:text-white">
              {pageTitle}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{pageSubtitle}</p>

            {error && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Google Sign-In Section (Login & Register Step A) */}
            {(isLogin || (isRegister && registerStep === 'form')) && (
              <div className="mt-6">
                {googleClientId ? (
                  <div className="flex justify-center">
                    <div
                      ref={googleBtnRef}
                      className="inline-flex h-[40px] items-center justify-center overflow-hidden rounded-full ring-1 ring-slate-200/80 transition dark:bg-[#131314] dark:ring-white/15"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setError(t('auth.googleNotConfigured'))}
                    className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 dark:border-white/15 dark:bg-[#181d2c] dark:text-slate-100 dark:hover:bg-[#22293d]"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.09A12 12 0 0 0 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.3 14.31A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.58.38-2.31V6.6H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l4-3.09Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l4 3.09c.94-2.83 3.58-4.93 6.7-4.93Z"
                      />
                    </svg>
                    <span>{t('auth.googleButton')}</span>
                  </button>
                )}

                <div className="relative my-6 flex items-center">
                  <div className="flex-1 border-t border-slate-200 dark:border-white/10" />
                  <span className="px-3 text-xs font-medium text-slate-400">
                    {t('auth.orDivider')}
                  </span>
                  <div className="flex-1 border-t border-slate-200 dark:border-white/10" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Full Name (Register Step A) */}
              {isRegister && registerStep === 'form' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('auth.fullName')}
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t('auth.fullNamePlaceholder')}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {/* Email input (Login, Register Step A, Forgot Step 1, or standalone verify) */}
              {(isLogin || (isRegister && registerStep === 'form') || isForgot || isVerifyStandalone) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('auth.email')}
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t('auth.emailPlaceholder')}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {/* Compact Email Summary Pill (Inline Register OTP & Forgot OTP) */}
              {(isRegisterOtp || isForgotOtp) && (
                <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-slate-900/70">
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {email}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSuccess(null);
                      if (isRegisterOtp) {
                        setRegisterStep('form');
                      } else {
                        navigate('/forgot-password');
                      }
                    }}
                    className="ml-2 shrink-0 cursor-pointer font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {t('auth.editEmail')}
                  </button>
                </div>
              )}

              {/* 6-Box Numeric OTP Input (Inline on /register after submit, or dedicated /forgot-password/verify-otp) */}
              {showOtpBoxes && (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {t('auth.otpLabel')}
                    </label>
                    <button
                      type="button"
                      disabled={resendCooldown > 0 || submitting}
                      onClick={handleResendOtp}
                      className="cursor-pointer text-xs font-semibold text-indigo-600 transition hover:underline disabled:cursor-not-allowed disabled:text-slate-400 dark:text-indigo-400 dark:disabled:text-slate-500"
                    >
                      {resendCooldown > 0
                        ? t('auth.resendIn', { seconds: resendCooldown })
                        : t('auth.resendOtp')}
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-6 gap-2">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        aria-label={`OTP digit ${idx + 1}`}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/80 text-center font-mono text-lg font-bold text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-white/15 dark:bg-slate-900/90 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-slate-800"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Password Field (Login, Register Step A, Reset Password) */}
              {(isLogin || (isRegister && registerStep === 'form') || isReset) && (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {isReset ? t('auth.newPassword') : t('auth.password')}
                    </label>
                    {isLogin && (
                      <Link
                        to="/forgot-password"
                        className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        {t('auth.forgotPassword')}
                      </Link>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t('auth.passwordPlaceholder')}
                      className={passwordInputClass}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {((isRegister && registerStep === 'form') || isReset) && password.length > 0 && (
                    <div className="mt-2 flex gap-1.5">
                      {[1, 2, 3].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            passwordScore >= level
                              ? passwordScore === 3
                                ? 'bg-emerald-500'
                                : passwordScore === 2
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              : 'bg-slate-200 dark:bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Confirm Password Field (Register Step A & Reset Password) */}
              {((isRegister && registerStep === 'form') || isReset) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('auth.confirmPassword')}
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={t('auth.confirmPasswordPlaceholder')}
                      className={passwordInputClass}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Consent Checkboxes on Register Step A */}
              {isRegister && registerStep === 'form' && (
                <div className="space-y-3 pt-1">
                  {/* REQUIRED: Privacy Policy & Terms of Service */}
                  <label className="group flex cursor-pointer select-none items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      data-testid="agree-terms-checkbox"
                      className="peer sr-only"
                    />
                    <span className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-white transition peer-checked:border-indigo-600 peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500/40 group-hover:border-indigo-400 dark:border-white/25 dark:bg-slate-800 dark:peer-checked:border-indigo-500 dark:peer-checked:bg-indigo-500">
                      {agreeTerms && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span>
                      {t('auth.agreeTermsPrefix')}{' '}
                      <Link
                        to="/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        {t('auth.privacyPolicy')}
                      </Link>{' '}
                      {t('auth.and')}{' '}
                      <Link
                        to="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        {t('auth.termsOfService')}
                      </Link>
                      <span className="ml-0.5 text-rose-500">*</span>
                    </span>
                  </label>
                </div>
              )}

              {/* Remember Me Checkbox on Login */}
              {isLogin && (
                <label className="group inline-flex cursor-pointer select-none items-center gap-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="flex h-[18px] w-[18px] items-center justify-center rounded-md border border-slate-300 bg-white text-white transition peer-checked:border-indigo-600 peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500/40 group-hover:border-indigo-400 dark:border-white/25 dark:bg-slate-800 dark:peer-checked:border-indigo-500 dark:peer-checked:bg-indigo-500">
                    {rememberMe && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <span>{t('auth.rememberMe')}</span>
                </label>
              )}

              <button type="submit" disabled={submitting} className={primaryBtnClass}>
                {submitLabel}
              </button>
            </form>

            {/* Footer Switch Links */}
            <div className="mt-6 border-t border-slate-200/80 pt-5 text-center text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
              {isForgot || isForgotOtp || isReset || isVerifyStandalone || isRegisterOtp ? (
                <button
                  type="button"
                  onClick={() => handleSmoothSwitch('/login')}
                  className="cursor-pointer font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {t('auth.backToLogin')}
                </button>
              ) : (
                <>
                  {isRegister ? t('auth.hasAccount') : t('auth.noAccount')}{' '}
                  <button
                    type="button"
                    onClick={() => handleSmoothSwitch(isRegister ? '/login' : '/register')}
                    className="cursor-pointer font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {isRegister ? t('auth.goLogin') : t('auth.goRegister')}
                  </button>
                </>
              )}
            </div>
          </div>
          </div>
        </div>
      </main>
    </div>
  );
};
