import { localizeApiMessage } from '../utils/localizeApiMessage';

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface GoogleLoginRequest {
  idToken: string;
  rememberMe: boolean;
}

export interface VerifyEmailRequest {
  email: string;
  otp: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface VerifyResetOtpRequest {
  email: string;
  otp: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword?: string | null;
  newPassword: string;
  revokeOtherSessions?: boolean;
}

export interface AuthConfigResponse {
  googleClientId: string;
  googleEnabled: boolean;
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
  rememberMeRefreshTokenTtlSeconds: number;
}

export interface AuthResponse {
  accessToken?: string;
  refreshToken?: string;
  accessTokenExpiresInSeconds?: number;
  refreshTokenExpiresInSeconds?: number;
  sessionExpiresAt?: string;
  sessionId?: number;
  user?: {
    id: number;
    email: string;
    fullName: string;
    avatarUrl?: string | null;
  };
  message?: string;
}

export interface UserProfile {
  id: number;
  email: string;
  username: string | null;
  usernameChangedAt: string | null;
  fullName: string;
  avatarUrl: string | null;
  phone: string | null;
  showPhone: boolean;
  emailBudgetAlertsEnabled?: boolean;
  emailScheduleRemindersEnabled?: boolean;
  emailTaskRemindersEnabled?: boolean;
  showBirthdayToFamily?: boolean;
  hideBirthYear?: boolean;
  dateOfBirth: string | null;
  gender: string | null;
  emailVerified: boolean;
  hasPassword: boolean;
  linkedProviders: string[];
  systemAdmin?: boolean;
  systemRole?: 'SUPER_ADMIN' | 'SUB_ADMIN' | 'USER';
}

export interface UpdateProfileRequest {
  fullName?: string;
  username?: string | null;
  phone?: string | null;
  showPhone?: boolean;
  emailBudgetAlertsEnabled?: boolean;
  emailScheduleRemindersEnabled?: boolean;
  emailTaskRemindersEnabled?: boolean;
  showBirthdayToFamily?: boolean;
  hideBirthYear?: boolean;
  dateOfBirth?: string | null;
  gender?: string | null;
  avatarUrl?: string | null;
}

export interface UserLookup {
  id: number;
  username: string;
  fullName: string;
  avatarUrl: string | null;
}

export interface DashboardSummary {
  familyCount: number;
  activeSessionCount: number;
  unreadNotificationCount: number;
  linkedProviders: string[];
}

export interface SessionItem {
  id: number;
  deviceType: string | null;
  deviceName: string | null;
  operatingSystem: string | null;
  browser: string | null;
  ipAddress: string | null;
  locationCountry: string | null;
  locationRegion: string | null;
  locationCity: string | null;
  locationSource: string | null;
  lastSeenAt: string | null;
  createdAt: string | null;
  expiresAt: string;
  isCurrent: boolean;
}

export interface LoginHistoryItem {
  id: number;
  sessionId: number | null;
  loginMethod: 'PASSWORD' | 'GOOGLE' | string;
  outcome: 'SUCCESS' | 'FAILED' | 'BLOCKED' | string;
  failureReason: string | null;
  deviceType: string | null;
  deviceName: string | null;
  operatingSystem: string | null;
  browser: string | null;
  ipAddress: string | null;
  locationCountry: string | null;
  locationRegion: string | null;
  locationCity: string | null;
  locationSource: string | null;
  suspicious: boolean;
  suspiciousReason: string | null;
  occurredAt: string;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

const ACCESS_KEY = 'hometogether_access_token';
const REFRESH_KEY = 'hometogether_refresh_token';
const DEVICE_KEY = 'hometogether_device_id';
const API_BASE = '/api/auth';

export function getOrCreateDeviceId(): string {
  try {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return '';
  }
}

export function getAccessToken(): string | null {
  return window.localStorage.getItem(ACCESS_KEY) || window.sessionStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return window.localStorage.getItem(REFRESH_KEY) || window.sessionStorage.getItem(REFRESH_KEY);
}

function isRemembered(): boolean {
  return Boolean(window.localStorage.getItem(REFRESH_KEY) || window.localStorage.getItem(ACCESS_KEY));
}

export function persistAuthSession(data: AuthResponse, rememberMe: boolean): void {
  const storage = rememberMe ? window.localStorage : window.sessionStorage;
  const other = rememberMe ? window.sessionStorage : window.localStorage;
  other.removeItem(ACCESS_KEY);
  other.removeItem(REFRESH_KEY);
  if (data.accessToken) storage.setItem(ACCESS_KEY, data.accessToken);
  if (data.refreshToken) storage.setItem(REFRESH_KEY, data.refreshToken);
}

export function clearAuthSession(): void {
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
  window.sessionStorage.removeItem(ACCESS_KEY);
  window.sessionStorage.removeItem(REFRESH_KEY);
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Device-Id': getOrCreateDeviceId(),
  };
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: { ...headers, ...(init?.headers as Record<string, string> | undefined) },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(localizeApiMessage(data.message || `HTTP ${res.status}`));
  }
  return data as T;
}

let refreshInFlight: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  refreshInFlight = (async () => {
    try {
      const data = await requestJson<AuthResponse>('/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
      if (data.accessToken) {
        persistAuthSession(data, isRemembered());
        return data.accessToken;
      }
      clearAuthSession();
      return null;
    } catch {
      clearAuthSession();
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export const AUTH_EXPIRED_EVENT = 'hometogether:auth-expired';

export async function apiFetch<T>(url: string, init?: RequestInit, allowRetry = true): Promise<T> {
  let token = getAccessToken();
  if (!token && allowRetry) {
    token = await tryRefreshAccessToken();
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Device-Id': getOrCreateDeviceId(),
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers,
  });

  if (res.status === 401 && allowRetry) {
    const newToken = await tryRefreshAccessToken();
    if (newToken) {
      return apiFetch<T>(url, init, false);
    }
    const hadSession = Boolean(getAccessToken() || getRefreshToken());
    clearAuthSession();
    if (hadSession && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }
    throw new Error('UNAUTHORIZED');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(localizeApiMessage(data.message || `HTTP ${res.status}`));
  }
  return data as T;
}

export const authApi = {
  getConfig: () => requestJson<AuthConfigResponse>('/config', { method: 'GET' }),
  login: (payload: LoginRequest) =>
    requestJson<AuthResponse>('/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload: RegisterRequest) =>
    requestJson<AuthResponse>('/register', { method: 'POST', body: JSON.stringify(payload) }),
  verifyEmail: (payload: VerifyEmailRequest) =>
    requestJson<{ message: string }>('/verify-email', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resendVerification: (payload: ResendVerificationRequest) =>
    requestJson<{ message: string }>('/resend-verification', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  googleLogin: (payload: GoogleLoginRequest) =>
    requestJson<AuthResponse>('/google', { method: 'POST', body: JSON.stringify(payload) }),
  forgotPassword: (payload: ForgotPasswordRequest) =>
    requestJson<{ message: string }>('/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  verifyResetOtp: (payload: VerifyResetOtpRequest) =>
    requestJson<{ message: string }>('/verify-reset-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resetPassword: (payload: ResetPasswordRequest) =>
    requestJson<{ message: string }>('/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const accountApi = {
  logout: () => apiFetch<{ message: string }>('/api/auth/logout', { method: 'POST' }, false),
  logoutAll: (keepCurrentSession = true) =>
    apiFetch<{ message: string }>('/api/auth/logout-all', {
      method: 'POST',
      body: JSON.stringify({ keepCurrentSession }),
    }),
  changePassword: (payload: ChangePasswordRequest) =>
    apiFetch<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  linkGoogle: (idToken: string) =>
    apiFetch<{ message: string }>('/api/auth/google/link', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    }),
  unlinkGoogle: () =>
    apiFetch<{ message: string }>('/api/auth/google/unlink', { method: 'DELETE' }),
  getSessions: () => apiFetch<SessionItem[]>('/api/users/me/sessions', { method: 'GET' }),
  revokeSession: (sessionId: number) =>
    apiFetch<{ message: string }>(`/api/users/me/sessions/${sessionId}`, { method: 'DELETE' }),
  getLoginHistory: (params: {
    page?: number;
    size?: number;
    outcome?: string;
    loginMethod?: string;
  }) => {
    const qs = new URLSearchParams();
    qs.set('page', String(params.page ?? 0));
    qs.set('size', String(params.size ?? 10));
    if (params.outcome) qs.set('outcome', params.outcome);
    if (params.loginMethod) qs.set('loginMethod', params.loginMethod);
    return apiFetch<PageResponse<LoginHistoryItem>>(`/api/users/me/login-history?${qs.toString()}`, {
      method: 'GET',
    });
  },
  getProfile: () => apiFetch<UserProfile>('/api/users/me', { method: 'GET' }),
  updateProfile: (payload: UpdateProfileRequest) =>
    apiFetch<UserProfile>('/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  uploadAvatar: async (file: File): Promise<UserProfile> => {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/users/me/avatar', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) throw new Error('Upload failed');
    return res.json();
  },
  lookupUser: (username: string) =>
    apiFetch<UserLookup>(`/api/users/lookup?username=${encodeURIComponent(username)}`, {
      method: 'GET',
    }),
  getDashboardSummary: () =>
    apiFetch<DashboardSummary>('/api/dashboard/summary', { method: 'GET' }),
};

export interface NotificationItem {
  id: number;
  title: string;
  content: string;
  type: string;
  referenceType: string | null;
  referenceId: number | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  unreadCount: number;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export const notificationApi = {
  list: (unreadOnly = false, page = 0, size = 15) =>
    apiFetch<NotificationListResponse>(
      `/api/notifications?unreadOnly=${unreadOnly}&page=${page}&size=${size}`,
      { method: 'GET' }
    ),
  markRead: (id: number) =>
    apiFetch<{ message: string }>(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () =>
    apiFetch<{ message: string }>('/api/notifications/read-all', { method: 'POST' }),
};


export interface FamilySummary {
  id: number;
  name: string;
  description: string | null;
  avatarUrl: string | null;
  status: string;
  myRole: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER' | string;
  myIsAdmin: boolean;
  memberCount: number;
  createdAt: string;
}

export interface FamilyMemberItem {
  userId: number;
  fullName: string;
  email: string;
  username: string | null;
  phone: string | null;
  avatarUrl: string | null;
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER' | string;
  isAdmin: boolean;
  familyTitle?: string | null;
  isDefaultRepresentative: boolean;
  joinedAt: string | null;
}

export interface FamilyDetail {
  id: number;
  name: string;
  description: string | null;
  avatarUrl: string | null;
  status: string;
  defaultRepresentativeUserId: number | null;
  myRole: string;
  myIsAdmin: boolean;
  members: FamilyMemberItem[];
  createdAt: string;
}

export interface InvitationItem {
  id: number;
  familyId: number;
  familyName: string;
  inviteMethod: 'EMAIL' | 'USERNAME' | string;
  invitedEmail: string | null;
  invitedUserId: number | null;
  invitedUsername: string | null;
  status: string;
  expiresAt: string;
  createdAt: string;
}

export interface InvitationCreatedResponse {
  id: number;
  inviteMethod: 'EMAIL' | 'USERNAME' | string;
  invitedEmail: string | null;
  invitedUsername: string | null;
  inviteToken: string | null;
  expiresAt: string;
  message: string;
}

export interface InviteLinkCreatedResponse {
  id: number;
  token: string;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string;
}

export interface InviteLinkItem {
  id: number;
  code: string | null;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string;
  createdAt: string;
}

export interface JoinRequestItem {
  id: number;
  userId: number;
  fullName: string;
  username: string | null;
  avatarUrl: string | null;
  status: string;
  createdAt: string;
}

export const familyApi = {
  list: () => apiFetch<FamilySummary[]>('/api/families', { method: 'GET' }),
  create: (payload: { name: string; description?: string | null; avatarUrl?: string | null }) =>
    apiFetch<FamilySummary>('/api/families', { method: 'POST', body: JSON.stringify(payload) }),
  getDetail: (familyId: number) =>
    apiFetch<FamilyDetail>(`/api/families/${familyId}`, { method: 'GET' }),
  update: (
    familyId: number,
    payload: { name?: string; description?: string | null; avatarUrl?: string | null }
  ) =>
    apiFetch<FamilyDetail>(`/api/families/${familyId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  uploadAvatar: async (familyId: number, file: File): Promise<FamilyDetail> => {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/families/${familyId}/avatar`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) throw new Error('Upload failed');
    return res.json();
  },
  invite: (familyId: number, payload: { email?: string; username?: string }) =>
    apiFetch<InvitationCreatedResponse>(`/api/families/${familyId}/invitations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listInvitations: (familyId: number) =>
    apiFetch<InvitationItem[]>(`/api/families/${familyId}/invitations`, { method: 'GET' }),
  revokeInvitation: (familyId: number, invitationId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/invitations/${invitationId}`, {
      method: 'DELETE',
    }),
  listMyPendingInvitations: () =>
    apiFetch<InvitationItem[]>('/api/family-invitations/pending', { method: 'GET' }),
  acceptInvitation: (token: string) =>
    apiFetch<{ message: string }>(`/api/family-invitations/${encodeURIComponent(token)}/accept`, {
      method: 'POST',
    }),
  rejectInvitation: (token: string) =>
    apiFetch<{ message: string }>(`/api/family-invitations/${encodeURIComponent(token)}/reject`, {
      method: 'POST',
    }),
  acceptInvitationById: (invitationId: number) =>
    apiFetch<{ message: string }>(`/api/family-invitations/${invitationId}/accept-by-id`, {
      method: 'POST',
    }),
  rejectInvitationById: (invitationId: number) =>
    apiFetch<{ message: string }>(`/api/family-invitations/${invitationId}/reject-by-id`, {
      method: 'POST',
    }),
  createInviteLink: (familyId: number, payload?: { expiresInHours?: number; maxUses?: number | null }) =>
    apiFetch<InviteLinkCreatedResponse>(`/api/families/${familyId}/invite-links`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    }),
  listInviteLinks: (familyId: number) =>
    apiFetch<InviteLinkItem[]>(`/api/families/${familyId}/invite-links`, { method: 'GET' }),
  revokeInviteLink: (familyId: number, linkId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/invite-links/${linkId}`, {
      method: 'DELETE',
    }),
  requestJoinViaLink: (token: string) =>
    apiFetch<{ message: string }>(`/api/family-invite-links/${encodeURIComponent(token)}/request-join`, {
      method: 'POST',
    }),
  listJoinRequests: (familyId: number) =>
    apiFetch<JoinRequestItem[]>(`/api/families/${familyId}/join-requests`, { method: 'GET' }),
  approveJoinRequest: (familyId: number, requestId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/join-requests/${requestId}/approve`, {
      method: 'POST',
    }),
  rejectJoinRequest: (familyId: number, requestId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/join-requests/${requestId}/reject`, {
      method: 'POST',
    }),
  updateMemberRole: (familyId: number, userId: number, role: 'MEMBER' | 'VIEWER') =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/members/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  updateMemberFamilyTitle: (familyId: number, userId: number, familyTitle: string) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/members/${userId}/family-title`, {
      method: 'PATCH',
      body: JSON.stringify({ familyTitle }),
    }),
  transferAdmin: (familyId: number, targetUserId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/transfer-admin`, {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    }),
  transferOwnership: (familyId: number, targetUserId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/transfer-ownership`, {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    }),
  removeMember: (familyId: number, userId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/members/${userId}`, {
      method: 'DELETE',
    }),
  leave: (familyId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/leave`, { method: 'POST' }),
  disband: (familyId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/disband`, { method: 'POST' }),
};
