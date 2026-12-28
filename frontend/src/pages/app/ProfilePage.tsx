import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, CheckCircle2, Eye, EyeOff, Mail, Save, User as UserIcon } from 'lucide-react';
import { accountApi, type UserProfile } from '../../services/authApi';
import { GlassSelect } from '../../components/GlassSelect';
import { GlassDatePicker } from '../../components/GlassDatePicker';
import { useToast } from '../../components/ToastProvider';

interface ProfilePageProps {
  profile: UserProfile | null;
  onProfileUpdated: (next: UserProfile) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ profile, onProfileUpdated }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [showPhone, setShowPhone] = useState(true);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [showBirthdayToFamily, setShowBirthdayToFamily] = useState(true);
  const [hideBirthYear, setHideBirthYear] = useState(false);
  const [gender, setGender] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName || '');
    setUsername(profile.username || '');
    setPhone(profile.phone || '');
    setShowPhone(profile.showPhone !== false);
    setDateOfBirth(profile.dateOfBirth || '');
    setShowBirthdayToFamily(profile.showBirthdayToFamily !== false);
    setHideBirthYear(Boolean(profile.hideBirthYear));
    setGender(profile.gender || '');
    setAvatarUrl(profile.avatarUrl || '');
  }, [profile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const updated = await accountApi.uploadAvatar(file);
      setAvatarUrl(updated.avatarUrl || '');
      onProfileUpdated(updated);
      toast.push('success', t('profile.avatarUploaded', 'Đã cập nhật ảnh đại diện.'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('profile.saveError'));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(null);
    setError(null);
    try {
      const updated = await accountApi.updateProfile({
        fullName: fullName.trim(),
        username: username.trim() || null,
        phone: phone.trim() || null,
        showPhone,
        showBirthdayToFamily,
        hideBirthYear,
        dateOfBirth: dateOfBirth || null,
        gender: gender || null,
        avatarUrl: avatarUrl.trim() || null,
      });
      onProfileUpdated(updated);
      setSuccess(t('profile.saved'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('profile.saveError'));
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
        {t('common.loading', 'Loading...')}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('profile.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t('profile.subtitle')}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="app-glass-card space-y-6 rounded-3xl p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-200/70 pb-6 dark:border-slate-800">
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleAvatarUpload}
          />
          <button
            type="button"
            disabled={uploadingAvatar}
            onClick={() => avatarInputRef.current?.click()}
            className="group relative cursor-pointer rounded-full focus:outline-none"
            title={t('profile.uploadAvatar', 'Chọn ảnh từ thiết bị')}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={profile.fullName}
                className="h-16 w-16 rounded-full object-cover ring-2 ring-indigo-500/25 transition group-hover:opacity-80"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 transition group-hover:bg-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300">
                <UserIcon className="h-7 w-7" />
              </div>
            )}
            <span className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm ring-2 ring-white dark:ring-slate-900">
              <Camera className="h-3 w-3" />
            </span>
          </button>
          <div>
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              {profile.fullName}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                {profile.email}
              </span>
              {profile.emailVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  {t('profile.verified')}
                </span>
              )}
            </div>
          </div>
        </div>

        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            {success}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t('profile.fullName')}
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={150}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t('profile.username')}
            </label>
            <div className="flex items-center rounded-xl border border-slate-300 bg-white/80 px-3 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80">
              <span className="text-sm text-slate-400">@</span>
              <input
                type="text"
                minLength={3}
                maxLength={30}
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/^@+/, '').toLowerCase())}
                placeholder="luyendv"
                className="w-full bg-transparent py-2.5 pl-1 text-sm text-slate-900 outline-none dark:text-white"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('profile.usernameHint')}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t('profile.phone')}
              </label>
              <button
                type="button"
                onClick={() => setShowPhone((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  showPhone
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-900/[0.06] text-slate-500 dark:bg-white/10 dark:text-slate-400'
                }`}
              >
                {showPhone ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {showPhone
                  ? t('profile.phoneVisible', 'Đang hiển thị')
                  : t('profile.phoneHidden', 'Đang ẩn SĐT')}
              </button>
            </div>
            <input
              type="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('profile.phonePlaceholder')}
              className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t('profile.dateOfBirth')}
              </label>
              <button
                type="button"
                onClick={() => setShowBirthdayToFamily((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  showBirthdayToFamily
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-900/[0.06] text-slate-500 dark:bg-white/10 dark:text-slate-400'
                }`}
              >
                {showBirthdayToFamily ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {showBirthdayToFamily
                  ? t('profile.birthdayPublic', 'Công khai với gia đình')
                  : t('profile.birthdayHidden', 'Đang ẩn ngày sinh')}
              </button>
            </div>
            <GlassDatePicker
              value={dateOfBirth}
              onChange={setDateOfBirth}
              placeholder={t('profile.dateOfBirth')}
            />
            {!dateOfBirth && (
              <p className="mt-1.5 rounded-xl border border-amber-300/60 bg-amber-50/75 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                🎂 {t('profile.dobEncourageHint', 'Chưa cập nhật ngày sinh — Thêm để nhận lời chúc và nhắc lịch từ gia đình')}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('profile.dobHint')}
            </p>
            <div className="mt-2.5 space-y-2 rounded-2xl border border-slate-900/[0.06] bg-white/50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
              <label className="flex cursor-pointer items-center justify-between gap-3 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {t('profile.showBirthdayToFamily', 'Hiển thị ngày/tháng sinh nhật cho gia đình')}
                </span>
                <input
                  type="checkbox"
                  checked={showBirthdayToFamily}
                  onChange={(e) => setShowBirthdayToFamily(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
              </label>
              <label
                className={`flex items-center justify-between gap-3 text-xs ${
                  showBirthdayToFamily ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                }`}
              >
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {t('profile.hideBirthYear', 'Chỉ hiện ngày/tháng (ẩn năm sinh)')}
                </span>
                <input
                  type="checkbox"
                  disabled={!showBirthdayToFamily}
                  checked={hideBirthYear}
                  onChange={(e) => setHideBirthYear(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
              </label>
              {!showBirthdayToFamily && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t(
                    'profile.birthdayHiddenNote',
                    'Khi ẩn, ngày sinh của bạn sẽ không hiển thị trên lịch gia đình và không gửi chuông/email nhắc sinh nhật.'
                  )}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t('profile.gender')}
            </label>
            <GlassSelect
              value={gender}
              onChange={setGender}
              options={[
                { value: '', label: t('profile.genderSelect') },
                { value: 'MALE', label: t('profile.genderMale') },
                { value: 'FEMALE', label: t('profile.genderFemale') },
                { value: 'OTHER', label: t('profile.genderOther') },
              ]}
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200/70 pt-5 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? t('profile.saving') : t('profile.save')}
          </button>
        </div>
      </form>
    </div>
  );
};
