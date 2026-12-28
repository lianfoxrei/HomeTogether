import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { useTranslation } from 'react-i18next';
import {
  ChevronDown,
  ChevronLeft,
  Lock,
  LogOut,
  X,
  type LucideIcon,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { UserProfile } from '../services/authApi';

export interface SidebarNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  requiresFamily?: boolean;
}

export interface SidebarNavGroup {
  id: string;
  label?: string;
  items: SidebarNavItem[];
}

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  navGroups: SidebarNavGroup[];
  accountNav: SidebarNavItem[];
  hasFamily: boolean;
  ready: boolean;
  activeFamilyName?: string | null;
  profile: UserProfile | null;
  onLockedClick: () => void;
  onLogoutClick: () => void;
  mobile?: boolean;
  onCloseMobile?: () => void;
}

const GROUPS_STORAGE_KEY = 'hometogether_sidebar_collapsed_groups';

function readInitialCollapsedGroups(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(GROUPS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  collapsed,
  onToggleCollapse,
  navGroups,
  accountNav,
  hasFamily,
  ready,
  activeFamilyName,
  profile,
  onLockedClick,
  onLogoutClick,
  mobile = false,
  onCloseMobile,
}) => {
  const { t } = useTranslation();
  const location = useLocation();
  const isCompact = !mobile && collapsed;

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(
    readInitialCollapsedGroups
  );

  const asideRef = useRef<HTMLElement | null>(null);
  const navContainerRef = useRef<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const groupBodyRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const chevronRef = useRef<HTMLSpanElement | null>(null);
  const initializedRef = useRef(false);

  const allGroups: SidebarNavGroup[] = [
    ...navGroups,
    {
      id: 'account',
      label: t('appNav.accountGroup'),
      items: accountNav,
    },
  ];

  const isRouteActive = useCallback(
    (item: SidebarNavItem) =>
      item.end
        ? location.pathname === item.to
        : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
    [location.pathname]
  );

  const allItems = allGroups.flatMap((g) => g.items);
  const activeRoute =
    allItems.find((item) => {
      const locked = Boolean(item.requiresFamily && ready && !hasFamily);
      return !locked && isRouteActive(item);
    })?.to ?? null;

  const activeGroupId =
    allGroups.find((g) => g.items.some((item) => item.to === activeRoute))?.id ?? null;

  const isActiveHiddenByGroup = Boolean(
    !isCompact && activeGroupId && collapsedGroups[activeGroupId]
  );

  // Measure & position the single gliding GSAP active pill accurately in both expanded & compact modes
  const syncIndicator = useCallback(
    (instant = false) => {
      const indicator = indicatorRef.current;
      const container = navContainerRef.current;
      if (!indicator || !container) return;

      const activeEl =
        activeRoute && !isActiveHiddenByGroup ? itemRefs.current[activeRoute] : null;
      if (!activeEl || activeEl.offsetParent === null) {
        gsap.to(indicator, { opacity: 0, duration: instant ? 0 : 0.16, ease: 'power2.out' });
        return;
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const containerRect = container.getBoundingClientRect();
      const elRect = activeEl.getBoundingClientRect();
      const targetX = elRect.left - containerRect.left + container.scrollLeft;
      const targetY = elRect.top - containerRect.top + container.scrollTop;
      const targetWidth = elRect.width;
      const targetHeight = elRect.height;

      if (prefersReduced || instant) {
        gsap.set(indicator, {
          x: targetX,
          y: targetY,
          width: targetWidth,
          height: targetHeight,
          opacity: 1,
          force3D: true,
        });
      } else {
        gsap.to(indicator, {
          x: targetX,
          y: targetY,
          width: targetWidth,
          height: targetHeight,
          opacity: 1,
          duration: 0.3,
          ease: 'power3.out',
          force3D: true,
          overwrite: 'auto',
        });
      }
    },
    [activeRoute, isActiveHiddenByGroup]
  );

  // Toggle collapsible menu group with smooth GSAP height animation
  const toggleGroup = (groupId: string) => {
    const nextCollapsed = !collapsedGroups[groupId];
    const bodyEl = groupBodyRefs.current[groupId];

    setCollapsedGroups((prev) => {
      const next = { ...prev, [groupId]: nextCollapsed };
      try {
        window.localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });

    if (!bodyEl) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    gsap.killTweensOf(bodyEl);

    if (prefersReduced) {
      gsap.set(bodyEl, {
        height: nextCollapsed ? 0 : 'auto',
        opacity: nextCollapsed ? 0 : 1,
      });
      requestAnimationFrame(() => syncIndicator(true));
      return;
    }

    if (nextCollapsed) {
      gsap.fromTo(
        bodyEl,
        { height: bodyEl.scrollHeight, opacity: 1 },
        {
          height: 0,
          opacity: 0,
          duration: 0.24,
          ease: 'power2.inOut',
          onUpdate: () => syncIndicator(true),
          onComplete: () => syncIndicator(true),
        }
      );
    } else {
      gsap.fromTo(
        bodyEl,
        { height: 0, opacity: 0 },
        {
          height: bodyEl.scrollHeight,
          opacity: 1,
          duration: 0.26,
          ease: 'power2.out',
          onUpdate: () => syncIndicator(true),
          onComplete: () => {
            gsap.set(bodyEl, { height: 'auto' });
            syncIndicator(true);
          },
        }
      );
    }
  };

  // GSAP 1: Smooth sidebar collapse/expand width + chevron rotation
  useLayoutEffect(() => {
    if (mobile || !asideRef.current) return;
    const asideEl = asideRef.current;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const targetWidth = collapsed ? 72 : 248;
    const ctx = gsap.context(() => {
      if (prefersReduced || !initializedRef.current) {
        gsap.set(asideEl, { width: targetWidth });
        if (chevronRef.current) {
          gsap.set(chevronRef.current, { rotation: collapsed ? 180 : 0 });
        }
      } else {
        gsap.to(asideEl, {
          width: targetWidth,
          duration: 0.3,
          ease: 'power3.out',
          onUpdate: () => syncIndicator(true),
          onComplete: () => syncIndicator(true),
        });
        if (chevronRef.current) {
          gsap.to(chevronRef.current, {
            rotation: collapsed ? 180 : 0,
            duration: 0.26,
            ease: 'power2.out',
          });
        }
      }
    }, asideEl);

    initializedRef.current = true;
    return () => ctx.revert();
  }, [collapsed, mobile, syncIndicator]);

  // Keep group heights clean when switching between compact and expanded sidebar modes
  useLayoutEffect(() => {
    allGroups.forEach((g) => {
      const bodyEl = groupBodyRefs.current[g.id];
      if (!bodyEl) return;
      const hidden = !isCompact && Boolean(collapsedGroups[g.id]);
      gsap.set(bodyEl, {
        height: hidden ? 0 : 'auto',
        opacity: hidden ? 0 : 1,
      });
    });
    const raf = requestAnimationFrame(() => syncIndicator(true));
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCompact]);

  // GSAP 2: Glide active pill when route changes
  useEffect(() => {
    syncIndicator(false);
  }, [activeRoute, hasFamily, ready, location.pathname, isActiveHiddenByGroup, syncIndicator]);

  // Keep pill locked to active item on any layout/resize shift
  useEffect(() => {
    const container = navContainerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      syncIndicator(true);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [syncIndicator]);

  const renderItem = (item: SidebarNavItem) => {
    const locked = Boolean(item.requiresFamily && ready && !hasFamily);
    const active = !locked && activeRoute === item.to;
    const Icon = item.icon;

    if (locked) {
      return (
        <button
          key={item.to}
          type="button"
          title={t('appNav.joinFamilyToUnlock')}
          onClick={onLockedClick}
          className={`relative z-10 flex h-9 cursor-not-allowed items-center rounded-xl text-slate-400/70 transition-colors dark:text-slate-500/70 ${
            isCompact ? 'mx-auto w-10 justify-center px-0' : 'w-full justify-between px-3'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            {!isCompact && (
              <span className="truncate text-[13px] font-normal">{item.label}</span>
            )}
          </span>
          {!isCompact && <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />}
        </button>
      );
    }

    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        ref={(el) => {
          itemRefs.current[item.to] = el;
        }}
        title={isCompact ? item.label : undefined}
        onClick={onCloseMobile}
        className={`group relative z-10 flex h-9 items-center rounded-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 ${
          isCompact ? 'mx-auto w-10 justify-center px-0' : 'w-full gap-2.5 px-3'
        } ${
          active
            ? 'font-semibold text-teal-800 dark:text-teal-200'
            : 'font-medium text-slate-600 hover:bg-slate-900/[0.045] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white'
        }`}
      >
        <Icon
          className={`h-4 w-4 shrink-0 transition-colors duration-150 ${
            active
              ? 'text-teal-700 dark:text-teal-300'
              : 'text-slate-500 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-slate-100'
          }`}
          strokeWidth={1.65}
        />
        {!isCompact && (
          <span className="truncate text-[13px] leading-none">{item.label}</span>
        )}
      </NavLink>
    );
  };

  return (
    <aside
      ref={asideRef}
      style={{ width: mobile ? 264 : collapsed ? 72 : 248 }}
      className={`app-glass-sidebar flex h-full shrink-0 flex-col justify-between overflow-hidden text-slate-900 select-none dark:text-slate-100 ${
        mobile ? '' : 'rounded-3xl'
      }`}
    >
      {/* Top: Brand Header + Collapse Control */}
      <div
        className={`flex items-center justify-between pt-4 pb-3 ${
          isCompact ? 'px-2' : 'px-4'
        }`}
      >
        <Link
          to="/"
          className={`flex min-w-0 items-center gap-2.5 ${isCompact ? 'mx-auto' : ''}`}
          title={t('brand.name')}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-teal-700/15 bg-teal-700/[0.08] dark:border-teal-400/20 dark:bg-teal-400/12">
            <BrandMark className="h-5 w-5" />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <p className="truncate text-[14px] font-bold tracking-tight text-slate-900 dark:text-white">
                {t('brand.name')}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {activeFamilyName || t('appNav.overview')}
              </p>
            </div>
          )}
        </Link>

        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        ) : (
          !isCompact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={t('appNav.collapseSidebar')}
              aria-label={t('appNav.collapseSidebar')}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <span ref={chevronRef} className="inline-flex">
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </button>
          )
        )}
      </div>

      {/* Expand control when collapsed */}
      {!mobile && isCompact && (
        <div className="flex justify-center pb-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={t('appNav.expandSidebar')}
            aria-label={t('appNav.expandSidebar')}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <span ref={chevronRef} className="inline-flex">
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
            </span>
          </button>
        </div>
      )}

      {/* Middle + Account Collapsible Groups with Single Gliding GSAP Active Pill */}
      <div
        ref={navContainerRef}
        className={`relative flex-1 overflow-x-hidden overflow-y-auto py-1 [scrollbar-width:none] ${
          isCompact ? 'px-2' : 'px-3'
        }`}
      >
        {/* Single GSAP-animated surface-step active pill (quiet hairline highlight, zero glow) */}
        <div
          ref={indicatorRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-0 rounded-xl border border-slate-900/[0.08] bg-white opacity-0 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)] dark:border-white/[0.12] dark:bg-white/[0.11] dark:shadow-none"
          style={{ width: 0, height: 36 }}
        />

        {allGroups.map((group, idx) => {
          const isGroupCollapsed = !isCompact && Boolean(collapsedGroups[group.id]);
          const hasActiveChild = group.id === activeGroupId;
          const isAccount = group.id === 'account';

          return (
            <div
              key={group.id}
              className={
                idx === 0
                  ? ''
                  : isAccount
                    ? isCompact
                      ? 'mt-2.5 border-t border-slate-900/[0.08] pt-2.5 dark:border-white/[0.08]'
                      : 'mt-4 border-t border-slate-900/[0.08] pt-3.5 dark:border-white/[0.08]'
                    : isCompact
                      ? 'mt-2'
                      : 'mt-4'
              }
            >
              {group.label && !isCompact && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={!isGroupCollapsed}
                  className="group/hdr mb-1 flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1 text-left transition-colors hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.05]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-[11px] font-semibold text-slate-500 group-hover/hdr:text-slate-800 dark:text-slate-400 dark:group-hover/hdr:text-slate-200">
                      {group.label}
                    </span>
                    {isGroupCollapsed && hasActiveChild && (
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-200 group-hover/hdr:text-slate-800 dark:text-slate-500 dark:group-hover/hdr:text-slate-200 ${
                      isGroupCollapsed ? '-rotate-90' : 'rotate-0'
                    }`}
                    strokeWidth={1.65}
                  />
                </button>
              )}

              {group.label && isCompact && idx > 0 && !isAccount && (
                <div className="mx-auto my-2 h-px w-6 bg-slate-900/[0.09] dark:bg-white/10" />
              )}

              <div
                ref={(el) => {
                  groupBodyRefs.current[group.id] = el;
                }}
                className="overflow-hidden"
                style={{
                  height: isGroupCollapsed ? 0 : 'auto',
                  opacity: isGroupCollapsed ? 0 : 1,
                }}
              >
                <div className="space-y-1">{group.items.map(renderItem)}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer: Calm Profile Row */}
      <div className={`border-t border-slate-900/[0.08] dark:border-white/[0.08] ${isCompact ? 'p-2' : 'p-3'}`}>
        <div
          className={`flex items-center rounded-xl transition-colors ${
            isCompact
              ? 'justify-center p-1'
              : 'justify-between gap-2 px-2 py-1.5 hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06]'
          }`}
        >
          <Link
            to="/app/profile"
            onClick={onCloseMobile}
            className={`flex min-w-0 items-center gap-2.5 ${isCompact ? '' : 'flex-1'}`}
            title={profile?.fullName || t('appNav.profile')}
          >
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.fullName || t('appNav.profile')}
                className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-slate-900/10 dark:ring-white/15"
              />
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-semibold text-white dark:bg-teal-600">
                {(profile?.fullName || 'H').charAt(0).toUpperCase()}
              </span>
            )}
            {!isCompact && (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
                  {profile?.fullName || t('appNav.profile')}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {profile?.username ? `@${profile.username}` : profile?.email || ''}
                </p>
              </div>
            )}
          </Link>

          {!isCompact && (
            <button
              type="button"
              onClick={onLogoutClick}
              title={t('appNav.logout')}
              aria-label={t('appNav.logout')}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-500/12 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
