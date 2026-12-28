import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  AtSign,
  Camera,
  Check,
  Copy,
  Crown,
  History,
  KeyRound,
  LogOut,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  accountApi,
  familyApi,
  type FamilyDetail,
  type InvitationItem,
  type InviteLinkItem,
  type JoinRequestItem,
  type UserLookup,
} from '../../services/authApi';
import { useToast } from '../../components/ToastProvider';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { GlassSelect } from '../../components/GlassSelect';
import { PaginationBar } from '../../components/PaginationBar';

const AUDIT_PAGE_SIZE = 10;
import { auditApi, type AuditLogItem } from '../../services/heritageApi';

interface FamilyDetailPageProps {
  currentUserId: number | null;
  onFamiliesChanged?: () => void;
}

/**
 * Translates internal audit action codes into plain, warm, everyday language
 * that any family member can understand (zero technical codes or jargon).
 */
function describeActivity(action: string, lang: string): { text: string; tone: string } {
  const code = (action || '').toUpperCase();
  const l = lang?.startsWith('en') ? 'en' : lang?.startsWith('ja') ? 'ja' : lang?.startsWith('zh') ? 'zh' : 'vi';
  const map: Record<string, { vi: string; en: string; ja: string; zh: string; tone: string }> = {
    FAMILY_CREATED: {
      vi: 'Tạo không gian gia đình mới',
      en: 'Created the family space',
      ja: '新しい家族スペースを作成しました',
      zh: '创建了家庭空间',
      tone: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
    },
    FAMILY_UPDATED: {
      vi: 'Chỉnh sửa thông tin gia đình',
      en: 'Updated family details',
      ja: '家族情報を更新しました',
      zh: '修改了家庭信息',
      tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    FAMILY_DISBANDED: {
      vi: 'Giải tán gia đình',
      en: 'Disbanded the family',
      ja: '家族を解散しました',
      zh: '解散了家庭',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    INVITATION_SENT: {
      vi: 'Gửi lời mời tham gia gia đình',
      en: 'Sent a family invitation',
      ja: '家族への招待を送信しました',
      zh: '发送了家庭邀请',
      tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    FAMILY_INVITATION_CREATED: {
      vi: 'Gửi lời mời tham gia gia đình',
      en: 'Sent a family invitation',
      ja: '家族への招待を送信しました',
      zh: '发送了家庭邀请',
      tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    FAMILY_INVITATION_REVOKED: {
      vi: 'Thu hồi lời mời tham gia',
      en: 'Revoked a pending invitation',
      ja: '招待を取り消しました',
      zh: '撤销了邀请',
      tone: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
    },
    FAMILY_INVITE_LINK_CREATED: {
      vi: 'Tạo liên kết mời tham gia gia đình',
      en: 'Created a family invite link',
      ja: '招待リンクを作成しました',
      zh: '创建了邀请链接',
      tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    FAMILY_INVITE_LINK_REVOKED: {
      vi: 'Thu hồi liên kết mời tham gia',
      en: 'Revoked a family invite link',
      ja: '招待リンクを無効化しました',
      zh: '撤销了邀请链接',
      tone: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
    },
    FAMILY_JOIN_REQUEST_APPROVED: {
      vi: 'Duyệt yêu cầu tham gia gia đình',
      en: 'Approved a join request',
      ja: '参加リクエストを承認しました',
      zh: '批准了加入申请',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    FAMILY_JOIN_REQUEST_REJECTED: {
      vi: 'Từ chối yêu cầu tham gia gia đình',
      en: 'Rejected a join request',
      ja: '参加リクエストを拒否しました',
      zh: '拒绝了加入申请',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    MEMBER_JOINED: {
      vi: 'Thêm thành viên mới vào gia đình',
      en: 'A new member joined the family',
      ja: '新しいメンバーが参加しました',
      zh: '新成员加入了家庭',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    FAMILY_MEMBER_JOINED: {
      vi: 'Thêm thành viên mới vào gia đình',
      en: 'A new member joined the family',
      ja: '新しいメンバーが参加しました',
      zh: '新成员加入了家庭',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    MEMBER_LEFT: {
      vi: 'Một thành viên đã rời khỏi gia đình',
      en: 'A member left the family',
      ja: 'メンバーが家族を退出しました',
      zh: '一位成员退出了家庭',
      tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    FAMILY_MEMBER_LEFT: {
      vi: 'Một thành viên đã rời khỏi gia đình',
      en: 'A member left the family',
      ja: 'メンバーが家族を退出しました',
      zh: '一位成员退出了家庭',
      tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    MEMBER_REMOVED: {
      vi: 'Xóa thành viên khỏi gia đình',
      en: 'Removed a member from the family',
      ja: 'メンバーを家族から削除しました',
      zh: '移除了家庭成员',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    FAMILY_MEMBER_REMOVED: {
      vi: 'Xóa thành viên khỏi gia đình',
      en: 'Removed a member from the family',
      ja: 'メンバーを家族から削除しました',
      zh: '移除了家庭成员',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    FAMILY_ROLE_CHANGED: {
      vi: 'Nâng / hạ chức vụ thành viên',
      en: 'Changed a member role',
      ja: 'メンバーの権限を変更しました',
      zh: '调整了成员角色权限',
      tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    MEMBER_ROLE_UPDATED: {
      vi: 'Nâng / hạ chức vụ thành viên',
      en: 'Changed a member role',
      ja: 'メンバーの権限を変更しました',
      zh: '调整了成员角色权限',
      tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    FAMILY_MEMBER_ROLE_UPDATED: {
      vi: 'Nâng / hạ chức vụ thành viên',
      en: 'Changed a member role',
      ja: 'メンバーの権限を変更しました',
      zh: '调整了成员角色权限',
      tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    ADMIN_TRANSFERRED: {
      vi: 'Chuyển quyền Quản trị viên (ADMIN)',
      en: 'Transferred family Admin role',
      ja: '管理者権限を移譲しました',
      zh: '移交了管理员权限',
      tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    FAMILY_ADMIN_TRANSFERRED: {
      vi: 'Chuyển quyền Quản trị viên (ADMIN)',
      en: 'Transferred family Admin role',
      ja: '管理者権限を移譲しました',
      zh: '移交了管理员权限',
      tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    OWNER_TRANSFERRED: {
      vi: 'Chuyển quyền Chủ gia đình (OWNER)',
      en: 'Transferred family Ownership',
      ja: 'オーナー権限を移譲しました',
      zh: '移交了家庭所有者权限',
      tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    FAMILY_OWNER_TRANSFERRED: {
      vi: 'Chuyển quyền Chủ gia đình (OWNER)',
      en: 'Transferred family Ownership',
      ja: 'オーナー権限を移譲しました',
      zh: '移交了家庭所有者权限',
      tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
  };
  const found = map[code];
  if (found) return { text: found[l], tone: found.tone };
  const fb = {
    vi: 'Cập nhật quản trị gia đình',
    en: 'Updated family governance',
    ja: '家族設定を更新しました',
    zh: '更新了家庭管理信息',
  };
  return { text: fb[l], tone: 'bg-slate-500/15 text-slate-600 dark:text-slate-300' };
}

export const FamilyDetailPage: React.FC<FamilyDetailPageProps> = ({
  currentUserId,
  onFamiliesChanged,
}) => {
  const { familyId } = useParams();
  const id = Number(familyId);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const { families, setActiveFamilyId } = useActiveFamily();

  useEffect(() => {
    if (id && !Number.isNaN(id)) {
      setActiveFamilyId(id);
    }
  }, [id, setActiveFamilyId]);

  const [detail, setDetail] = useState<FamilyDetail | null>(null);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequestItem[]>([]);
  const [inviteLinks, setInviteLinks] = useState<InviteLinkItem[]>([]);
  const [inviteCodeDays, setInviteCodeDays] = useState('7');
  const [inviteCodeMaxUses, setInviteCodeMaxUses] = useState('10');
  const [inviteCodeBusy, setInviteCodeBusy] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditPage, setAuditPage] = useState(0);
  const [auditTotalPages, setAuditTotalPages] = useState(0);
  const [auditTotalElements, setAuditTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'members' | 'invites' | 'activity'>('members');

  // Edit Family modal (OWNER & ADMIN)
  const [showEditFamily, setShowEditFamily] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingFamily, setSavingFamily] = useState(false);

  // Invite modal (2 clean tabs: Email & @username — no QR)
  const [showInvite, setShowInvite] = useState(false);
  const [inviteTab, setInviteTab] = useState<'email' | 'username'>('email');
  const [inviteEmail, setInviteEmail] = useState('');
  const [usernameQuery, setUsernameQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<UserLookup | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Liquid Glass confirmation modals
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [confirmDisbandOpen, setConfirmDisbandOpen] = useState(false);
  const [removingMember, setRemovingMember] = useState<{ userId: number; fullName: string } | null>(
    null
  );
  const [confirmBusy, setConfirmBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id || Number.isNaN(id)) return;
    setLoading(true);
    setError(null);
    try {
      const [d, logs] = await Promise.all([
        familyApi.getDetail(id),
        auditApi.listFamilyLogs(id, 0, AUDIT_PAGE_SIZE, 'FAMILY_INFO_MEMBERS').catch(() => null),
      ]);
      setDetail(d);
      if (logs) {
        setAuditLogs(logs.items);
        setAuditPage(0);
        setAuditTotalPages(logs.totalPages);
        setAuditTotalElements(logs.totalElements);
      } else {
        setAuditLogs([]);
        setAuditPage(0);
        setAuditTotalPages(0);
        setAuditTotalElements(0);
      }
      if (d.myRole === 'OWNER' || d.myIsAdmin) {
        const [inv, reqs, links] = await Promise.all([
          familyApi.listInvitations(id),
          familyApi.listJoinRequests(id),
          familyApi.listInviteLinks(id).catch(() => []),
        ]);
        setInvitations(inv);
        setJoinRequests(reqs);
        setInviteLinks(links);
      } else {
        setInvitations([]);
        setJoinRequests([]);
        setInviteLinks([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('family.loadError'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  const loadAuditPage = useCallback(
    async (nextPage: number) => {
      if (!id || Number.isNaN(id)) return;
      try {
        const logs = await auditApi.listFamilyLogs(id, nextPage, AUDIT_PAGE_SIZE, 'FAMILY_INFO_MEMBERS');
        setAuditLogs(logs.items);
        setAuditPage(logs.page);
        setAuditTotalPages(logs.totalPages);
        setAuditTotalElements(logs.totalElements);
      } catch {
        // keep current page
      }
    },
    [id]
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onProfileUpdated = () => {
      void load();
    };
    window.addEventListener('ht:profile-updated', onProfileUpdated);
    return () => window.removeEventListener('ht:profile-updated', onProfileUpdated);
  }, [load]);

  const canManage = Boolean(detail && (detail.myRole === 'OWNER' || detail.myIsAdmin));
  const isOwner = detail?.myRole === 'OWNER';
  const isAdmin = Boolean(detail?.myIsAdmin);

  const openEditFamilyModal = () => {
    if (!detail) return;
    setEditName(detail.name);
    setEditDesc(detail.description || '');
    setEditAvatar(detail.avatarUrl || '');
    setShowEditFamily(true);
  };

  const handleSaveFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setSavingFamily(true);
    try {
      await familyApi.update(id, {
        name: editName.trim(),
        description: editDesc.trim() || null,
        avatarUrl: editAvatar.trim() || null,
      });
      setShowEditFamily(false);
      await load();
      onFamiliesChanged?.();
      toast.push('success', t('family.updatedOk', 'Đã cập nhật thông tin gia đình.'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setSavingFamily(false);
    }
  };

  const openInviteModal = () => {
    setCreatedToken(null);
    setInviteEmail('');
    setUsernameQuery('');
    setLookupResult(null);
    setLookupError(null);
    setInviteTab('email');
    setShowInvite(true);
  };

  const handleInviteEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    try {
      const res = await familyApi.invite(id, { email: inviteEmail.trim() });
      setCreatedToken(res.inviteToken);
      setInviteEmail('');
      await load();
      toast.push('success', t('family.inviteCreatedOk'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.inviteError'));
    } finally {
      setInviting(false);
    }
  };

  const handleLookupUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameQuery.trim()) return;
    setLookupError(null);
    setLookupResult(null);
    try {
      const found = await accountApi.lookupUser(usernameQuery.trim());
      setLookupResult(found);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : t('family.userNotFound'));
    }
  };

  const handleConfirmInviteUsername = async () => {
    if (!lookupResult) return;
    setInviting(true);
    try {
      await familyApi.invite(id, { username: lookupResult.username });
      setShowInvite(false);
      await load();
      toast.push('success', t('family.inviteSentToUser', { username: lookupResult.username }));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.inviteError'));
    } finally {
      setInviting(false);
    }
  };

  const handleCopyToken = async () => {
    if (!createdToken) return;
    await navigator.clipboard.writeText(createdToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRoleChange = async (userId: number, role: 'MEMBER' | 'VIEWER') => {
    try {
      await familyApi.updateMemberRole(id, userId, role);
      await load();
      toast.push('success', t('family.roleUpdated'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const [customTitleUserId, setCustomTitleUserId] = useState<number | null>(null);
  const [customTitleText, setCustomTitleText] = useState('');

  const PRESET_FAMILY_TITLES = [
    'FATHER',
    'MOTHER',
    'GRANDFATHER',
    'GRANDMOTHER',
    'AUNT_PATERNAL',
    'UNCLE_YOUNGER',
    'AUNT_MATERNAL',
    'UNCLE_OLDER',
    'BIOLOGICAL_CHILD',
    'ADOPTED_CHILD',
    'DAUGHTER_IN_LAW',
    'SON_IN_LAW',
    'CHILD',
    'SIBLING',
    'OTHER',
  ];

  const handleFamilyTitleChange = async (userId: number, familyTitle: string) => {
    if (familyTitle === '__CUSTOM__') {
      const existing = detail?.members.find((m) => m.userId === userId)?.familyTitle ?? '';
      setCustomTitleUserId(userId);
      setCustomTitleText(PRESET_FAMILY_TITLES.includes(existing) ? '' : existing);
      return;
    }
    try {
      await familyApi.updateMemberFamilyTitle(id, userId, familyTitle);
      if (customTitleUserId === userId) {
        setCustomTitleUserId(null);
        setCustomTitleText('');
      }
      await load();
      toast.push('success', t('family.familyTitleUpdated'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const handleSaveCustomTitle = async (userId: number) => {
    const clean = customTitleText.trim();
    if (!clean) return;
    try {
      await familyApi.updateMemberFamilyTitle(id, userId, clean);
      setCustomTitleUserId(null);
      setCustomTitleText('');
      await load();
      toast.push('success', t('family.familyTitleUpdated'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const familyTitleLabel = (title?: string | null) => {
    if (!title) return null;
    switch (title) {
      case 'FATHER': return t('family.titleFather');
      case 'MOTHER': return t('family.titleMother');
      case 'GRANDFATHER': return t('family.titleGrandfather');
      case 'GRANDMOTHER': return t('family.titleGrandmother');
      case 'AUNT_PATERNAL': return t('family.titleAuntPaternal');
      case 'UNCLE_YOUNGER': return t('family.titleUncleYounger');
      case 'AUNT_MATERNAL': return t('family.titleAuntMaternal');
      case 'UNCLE_OLDER': return t('family.titleUncleOlder');
      case 'BIOLOGICAL_CHILD': return t('family.titleBiologicalChild');
      case 'ADOPTED_CHILD': return t('family.titleAdoptedChild');
      case 'DAUGHTER_IN_LAW': return t('family.titleDaughterInLaw');
      case 'SON_IN_LAW': return t('family.titleSonInLaw');
      case 'CHILD': return t('family.titleChild');
      case 'SIBLING': return t('family.titleSibling');
      case 'OTHER': return t('family.titleOther');
      default: return title;
    }
  };

  const handleTransferAdmin = async (userId: number) => {
    try {
      await familyApi.transferAdmin(id, userId);
      await load();
      toast.push('success', t('family.adminTransferred'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const handleTransferOwner = async (userId: number) => {
    try {
      await familyApi.transferOwnership(id, userId);
      await load();
      toast.push('success', t('family.ownerTransferred'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const confirmRemoveMember = async () => {
    if (!removingMember) return;
    setConfirmBusy(true);
    try {
      await familyApi.removeMember(id, removingMember.userId);
      setRemovingMember(null);
      await load();
      onFamiliesChanged?.();
      toast.push('success', t('family.memberRemoved'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setConfirmBusy(false);
    }
  };

  const confirmLeaveFamily = async () => {
    setConfirmBusy(true);
    try {
      await familyApi.leave(id);
      setConfirmLeaveOpen(false);
      toast.push('info', t('family.leftSuccess'));
      onFamiliesChanged?.();
      navigate('/app', { replace: true });
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setConfirmBusy(false);
    }
  };

  const confirmDisbandFamily = async () => {
    setConfirmBusy(true);
    try {
      await familyApi.disband(id);
      setConfirmDisbandOpen(false);
      toast.push('success', t('family.disbandedSuccess'));
      onFamiliesChanged?.();
      navigate('/app', { replace: true });
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setConfirmBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="app-glass-card mx-auto max-w-5xl rounded-3xl p-8 text-sm text-slate-500">
        {t('common.loading')}
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Link
          to="/app/families"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('family.backToList')}
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-6 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error || t('family.loadError')}
        </div>
      </div>
    );
  }

  const pendingCount = invitations.length + joinRequests.length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/app/families"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('family.backToList')}
        </Link>
        {families.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('overview.switchFamily')}:
            </span>
            <GlassSelect
              value={String(id)}
              onChange={(nextId) => {
                const num = Number(nextId);
                if (!num || num === id) return;
                const targetFam = families.find((f) => f.id === num);
                setActiveFamilyId(num);
                navigate(`/app/families/${num}`);
                if (targetFam) {
                  toast.push('info', t('overview.switchedFamily', { name: targetFam.name }));
                }
              }}
              size="sm"
              align="right"
              className="w-48"
              options={families.map((f) => ({ value: String(f.id), label: f.name }))}
            />
          </div>
        )}
      </div>

      {/* Pro SaaS Liquid Glass Family Hero Banner */}
      <div className="app-glass-card relative overflow-hidden rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            {detail.avatarUrl ? (
              <img
                src={detail.avatarUrl}
                alt={detail.name}
                className="h-16 w-16 shrink-0 rounded-2xl border border-white/60 object-cover shadow-sm dark:border-white/15"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-2xl font-bold text-white shadow-md shadow-indigo-500/20">
                {detail.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                  {detail.name}
                </h1>
                {isOwner && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    <Crown className="h-3 w-3" />
                    {t('family.roleOwner')}
                  </span>
                )}
                {isAdmin && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                    <ShieldCheck className="h-3 w-3" />
                    {t('family.roleAdmin')}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {detail.description || t('family.noDescription')}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {t('family.memberCount', { count: detail.members.length })}
              </p>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {canManage && (
              <button
                type="button"
                onClick={openEditFamilyModal}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.07] dark:text-slate-200 dark:hover:bg-white/12"
              >
                <Pencil className="h-3.5 w-3.5" />
                {t('family.editInfo', 'Sửa thông tin')}
              </button>
            )}
            {canManage && (
              <button
                type="button"
                onClick={openInviteModal}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                <UserPlus className="h-4 w-4" />
                {t('family.inviteMember')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfirmLeaveOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/70 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('family.leave')}
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={() => setConfirmDisbandOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/5 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/12 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('family.disband')}
              </button>
            )}
          </div>
        </div>

        {/* Clean SaaS Section Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-900/[0.07] pt-4 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'members'
                ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                : 'text-slate-600 hover:bg-slate-900/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.07]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {t('family.membersTitle')} ({detail.members.length})
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => setActiveTab('invites')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'invites'
                  ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                  : 'text-slate-600 hover:bg-slate-900/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.07]'
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              {t('family.pendingInvitesTitle')}
              {pendingCount > 0 && (
                <span className="rounded-full bg-white/25 px-1.5 py-0.5 text-[10px] font-bold">
                  {pendingCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'activity'
                ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                : 'text-slate-600 hover:bg-slate-900/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.07]'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            {t('audit.title')}
          </button>
        </div>
      </div>

      {/* TAB 1: Members */}
      {activeTab === 'members' && (
        <section className="app-glass-card rounded-3xl p-6">
          <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
            {detail.members.map((m) => {
              const isSelf = m.userId === currentUserId;
              return (
                <div
                  key={m.userId}
                  className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-1 last:pb-1"
                >
                  <div className="flex items-center gap-3.5">
                    {m.avatarUrl ? (
                      <img
                        src={m.avatarUrl}
                        alt={m.fullName}
                        className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-indigo-500/20"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-500/12 text-sm font-bold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200">
                        {m.fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {m.fullName}
                        </span>
                        {m.role === 'OWNER' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                            <Crown className="h-3 w-3" />
                            {t('family.roleOwner')}
                          </span>
                        )}
                        {m.isAdmin && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                            <ShieldCheck className="h-3 w-3" />
                            {t('family.roleAdmin')}
                          </span>
                        )}
                        {m.role !== 'OWNER' && !m.isAdmin && (
                          <span className="rounded-full bg-slate-900/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                            {m.role === 'VIEWER' ? t('family.roleViewer') : t('family.roleMember')}
                          </span>
                        )}
                        {m.isDefaultRepresentative && (
                          <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            {t('family.defaultRep')}
                          </span>
                        )}
                        {familyTitleLabel(m.familyTitle) && (
                          <span className="rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                            {familyTitleLabel(m.familyTitle)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {m.username ? `@${m.username} · ` : ''}
                        {m.email}
                        {m.phone ? (
                          <span className="ml-2 inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                            · <Phone className="h-3 w-3" /> {m.phone}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canManage && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <GlassSelect
                          value={
                            !m.familyTitle
                              ? ''
                              : PRESET_FAMILY_TITLES.includes(m.familyTitle)
                                ? m.familyTitle
                                : '__CUSTOM__'
                          }
                          onChange={(val) => void handleFamilyTitleChange(m.userId, val)}
                          size="sm"
                          align="right"
                          className="w-40"
                          placeholder={t('family.titleSelectPlaceholder')}
                          options={[
                            { value: '', label: t('family.titleUnset') },
                            { value: 'FATHER', label: t('family.titleFather') },
                            { value: 'MOTHER', label: t('family.titleMother') },
                            { value: 'GRANDFATHER', label: t('family.titleGrandfather') },
                            { value: 'GRANDMOTHER', label: t('family.titleGrandmother') },
                            { value: 'AUNT_PATERNAL', label: t('family.titleAuntPaternal') },
                            { value: 'UNCLE_YOUNGER', label: t('family.titleUncleYounger') },
                            { value: 'AUNT_MATERNAL', label: t('family.titleAuntMaternal') },
                            { value: 'UNCLE_OLDER', label: t('family.titleUncleOlder') },
                            { value: 'BIOLOGICAL_CHILD', label: t('family.titleBiologicalChild') },
                            { value: 'ADOPTED_CHILD', label: t('family.titleAdoptedChild') },
                            { value: 'DAUGHTER_IN_LAW', label: t('family.titleDaughterInLaw') },
                            { value: 'SON_IN_LAW', label: t('family.titleSonInLaw') },
                            { value: 'SIBLING', label: t('family.titleSibling') },
                            { value: '__CUSTOM__', label: t('family.titleCustomOption') },
                          ]}
                        />
                        {customTitleUserId === m.userId && (
                          <div className="flex items-center gap-1">
                            <input
                              value={customTitleText}
                              onChange={(e) => setCustomTitleText(e.target.value)}
                              maxLength={60}
                              placeholder={t('family.titleCustomPlaceholder')}
                              className="app-glass-input w-32 rounded-xl px-2.5 py-1.5 text-xs"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  void handleSaveCustomTitle(m.userId);
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => void handleSaveCustomTitle(m.userId)}
                              className="cursor-pointer rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              {t('common.save')}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    {!isSelf && (
                      <>
                      {canManage && m.role !== 'OWNER' && !m.isAdmin && (
                        <GlassSelect
                          value={m.role}
                          onChange={(val) =>
                            handleRoleChange(m.userId, val as 'MEMBER' | 'VIEWER')
                          }
                          size="sm"
                          align="right"
                          className="w-36"
                          options={[
                            { value: 'MEMBER', label: t('family.roleMember') },
                            { value: 'VIEWER', label: t('family.roleViewer') },
                          ]}
                        />
                      )}
                      {isAdmin && !m.isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleTransferAdmin(m.userId)}
                          className="cursor-pointer rounded-xl border border-indigo-500/25 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/10 dark:text-indigo-300"
                        >
                          {t('family.transferAdmin')}
                        </button>
                      )}
                      {isOwner && m.role !== 'OWNER' && (
                        <button
                          type="button"
                          onClick={() => handleTransferOwner(m.userId)}
                          className="cursor-pointer rounded-xl border border-amber-500/25 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/10 dark:text-amber-300"
                        >
                          {t('family.transferOwner')}
                        </button>
                      )}
                      {canManage && m.role !== 'OWNER' && (!m.isAdmin || isOwner) && (
                        <button
                          type="button"
                          onClick={() =>
                            setRemovingMember({ userId: m.userId, fullName: m.fullName })
                          }
                          className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300"
                          title={t('family.removeMember')}
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: Family Invite Codes, Pending Invitations & Join Requests (No QR) */}
      {activeTab === 'invites' && canManage && (
        <div className="space-y-6">
          {/* Family Invite Codes (FAM-XXXXXXXX) */}
          <section className="app-glass-card space-y-4 rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {t('family.inviteCodesTitle')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('family.inviteCodesHint')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-28">
                  <GlassSelect
                    size="sm"
                    value={inviteCodeDays}
                    onChange={setInviteCodeDays}
                    options={[
                      { value: '1', label: `1 ${t('genealogy.days')}` },
                      { value: '7', label: `7 ${t('genealogy.days')}` },
                      { value: '30', label: `30 ${t('genealogy.days')}` },
                    ]}
                  />
                </div>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={inviteCodeMaxUses}
                  onChange={(e) => setInviteCodeMaxUses(e.target.value)}
                  placeholder={t('genealogy.inviteMaxUses')}
                  className="app-glass-input w-24 rounded-xl px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={inviteCodeBusy}
                  onClick={async () => {
                    setInviteCodeBusy(true);
                    try {
                      const created = await familyApi.createInviteLink(id, {
                        expiresInHours: (Number(inviteCodeDays) || 7) * 24,
                        maxUses: Number(inviteCodeMaxUses) || undefined,
                      });
                      void navigator.clipboard?.writeText(created.token);
                      toast.push('success', t('family.inviteCodeCreated', { code: created.token }));
                      await load();
                    } catch (err) {
                      toast.push('error', err instanceof Error ? err.message : t('family.inviteError'));
                    } finally {
                      setInviteCodeBusy(false);
                    }
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t('family.createInviteCode')}
                </button>
              </div>
            </div>

            {inviteLinks.filter((l) => l.code).length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('family.noInviteCodes')}</p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {inviteLinks
                  .filter((l) => l.code)
                  .map((ic) => (
                    <div
                      key={ic.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/70 bg-white/70 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-white/[0.04]"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-bold tracking-wider text-emerald-700 dark:text-emerald-300">
                          {ic.code}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t('genealogy.inviteUsedCount', { used: ic.usedCount, max: ic.maxUses ?? '∞' })} ·{' '}
                          {new Date(ic.expiresAt).toLocaleDateString(i18n.language)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (!ic.code) return;
                            void navigator.clipboard?.writeText(ic.code);
                            toast.push('success', t('family.inviteCodeCopied', { code: ic.code }));
                          }}
                          className="cursor-pointer rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-900/5 dark:border-white/15 dark:text-slate-200"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await familyApi.revokeInviteLink(id, ic.id);
                              toast.push('info', t('family.inviteCodeRevoked'));
                              await load();
                            } catch (err) {
                              toast.push('error', err instanceof Error ? err.message : t('family.loadError'));
                            }
                          }}
                          className="cursor-pointer rounded-lg p-1 text-rose-600 hover:bg-rose-500/10"
                          title={t('family.revoke')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </section>

          {joinRequests.length > 0 && (
            <section className="app-glass-card rounded-3xl p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('family.joinRequestsTitle')} ({joinRequests.length})
              </h2>
              <div className="mt-3 divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
                {joinRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {req.fullName}
                      </p>
                      {req.username && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          @{req.username}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await familyApi.rejectJoinRequest(id, req.id);
                          await load();
                          toast.push('info', t('family.requestRejected'));
                        }}
                        className="rounded-xl border border-slate-900/10 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-white dark:border-white/12 dark:bg-white/5 dark:text-slate-300"
                      >
                        {t('family.decline')}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await familyApi.approveJoinRequest(id, req.id);
                          await load();
                          onFamiliesChanged?.();
                          toast.push('success', t('family.requestApproved'));
                        }}
                        className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        {t('family.approve')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="app-glass-card rounded-3xl p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('family.pendingInvitesTitle')} ({invitations.length})
              </h2>
              <button
                type="button"
                onClick={openInviteModal}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {t('family.inviteMember')}
              </button>
            </div>
            {invitations.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('family.noPendingInvites', 'Chưa có lời mời nào đang chờ phản hồi.')}
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
                {invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-4 py-3 text-sm"
                  >
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {inv.inviteMethod === 'USERNAME'
                        ? `@${inv.invitedUsername}`
                        : inv.invitedEmail}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await familyApi.revokeInvitation(id, inv.id);
                        await load();
                        toast.push('info', t('family.revoked'));
                      }}
                      className="cursor-pointer rounded-xl px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                    >
                      {t('family.revoke')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: Plain-Language Governance Activity Log */}
      {activeTab === 'activity' && (
        <section className="app-glass-card rounded-3xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <History className="h-4.5 w-4.5 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t('audit.title')}
            </h2>
          </div>
          {auditLogs.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t('audit.empty', 'Chưa có hoạt động nào gần đây.')}
            </p>
          ) : (
            <>
            <div className="space-y-2.5">
              {auditLogs.map((log) => {
                const desc = describeActivity(log.action, i18n.language);
                const actorName =
                  (log.actorUserId != null &&
                    detail.members.find((m) => m.userId === log.actorUserId)?.fullName) ||
                  t('audit.systemActor');
                return (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.04]"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-semibold ${desc.tone}`}
                        >
                          {desc.text}
                        </span>
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          · {actorName}
                        </span>
                      </div>
                      {log.reason &&
                        !/^(SUCCESS|ACTIVE|EMAIL|USERNAME)$/i.test(log.reason) && (
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {log.reason}
                          </p>
                        )}
                    </div>
                    <span className="shrink-0 text-xs text-slate-400 tabular-nums">
                      {new Date(log.createdAt).toLocaleString(i18n.language, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                );
              })}
            </div>
            <PaginationBar
              page={auditPage}
              totalPages={auditTotalPages}
              totalItems={auditTotalElements}
              onPageChange={(p) => void loadAuditPage(p)}
            />
            </>
          )}
        </section>
      )}

      {/* Edit Family Info Modal (OWNER & ADMIN) */}
      {showEditFamily && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setShowEditFamily(false)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('family.editInfo', 'Chỉnh sửa thông tin gia đình')}
              </h2>
              <button
                type="button"
                onClick={() => setShowEditFamily(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveFamily} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('family.nameLabel', 'Tên gia đình')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('family.descriptionLabel', 'Mô tả gia đình')}
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('family.avatarLabel', 'Ảnh gia đình (chọn từ thiết bị)')}
                </label>
                <div className="flex items-center gap-3">
                  {editAvatar ? (
                    <img
                      src={editAvatar}
                      alt={editName}
                      className="h-12 w-12 shrink-0 rounded-2xl object-cover ring-1 ring-slate-900/10 dark:ring-white/15"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/12 text-base font-bold text-indigo-700 dark:text-indigo-200">
                      {(editName || 'H').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-900/12 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200">
                    <Camera className="h-3.5 w-3.5" />
                    {uploadingAvatar
                      ? t('common.loading')
                      : t('family.choosePhotoFromDevice', 'Chọn ảnh từ thiết bị')}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setUploadingAvatar(true);
                        try {
                          const updated = await familyApi.uploadAvatar(id, file);
                          setEditAvatar(updated.avatarUrl || '');
                          await load();
                          onFamiliesChanged?.();
                          toast.push('success', t('family.updatedOk', 'Đã cập nhật ảnh gia đình.'));
                        } catch (err) {
                          toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
                        } finally {
                          setUploadingAvatar(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditFamily(false)}
                  className="rounded-xl border border-slate-900/10 px-4 py-2 text-sm text-slate-600 dark:border-white/12 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={savingFamily}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {t('profile.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2-Tab Invite Modal (Email & @username only — QR removed) */}
      {showInvite && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setShowInvite(false)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('family.inviteMember')}
              </h2>
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-900/[0.05] p-1 dark:bg-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  setInviteTab('email');
                  setCreatedToken(null);
                }}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  inviteTab === 'email'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                Email
              </button>
              <button
                type="button"
                onClick={() => {
                  setInviteTab('username');
                  setCreatedToken(null);
                }}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  inviteTab === 'username'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <AtSign className="h-3.5 w-3.5" />
                Username
              </button>
            </div>

            {inviteTab === 'email' && (
              <form onSubmit={handleInviteEmail} className="mt-4 space-y-3">
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="member@example.com"
                  className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
                />
                <button
                  type="submit"
                  disabled={inviting}
                  className="w-full cursor-pointer rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {t('family.sendInvite')}
                </button>
              </form>
            )}

            {inviteTab === 'username' && (
              <div className="mt-4 space-y-3">
                <form onSubmit={handleLookupUsername} className="flex gap-2">
                  <input
                    type="text"
                    value={usernameQuery}
                    onChange={(e) => setUsernameQuery(e.target.value)}
                    placeholder="@username"
                    className="app-glass-input flex-1 rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                  >
                    <Search className="h-3.5 w-3.5" />
                    {t('family.find')}
                  </button>
                </form>
                {lookupError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{lookupError}</p>
                )}
                {lookupResult && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.06] p-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {lookupResult.fullName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        @{lookupResult.username}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={inviting}
                      onClick={handleConfirmInviteUsername}
                      className="cursor-pointer rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      {t('family.sendInvite')}
                    </button>
                  </div>
                )}
              </div>
            )}

            {createdToken && (
              <div className="mt-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-3">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  {t('family.inviteCodeReady')}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 truncate rounded-lg bg-white/80 px-2.5 py-1.5 text-xs text-slate-800 dark:bg-slate-900/80 dark:text-slate-200">
                    {createdToken}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyToken}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmModal
        open={Boolean(removingMember)}
        title={t('family.removeMemberTitle')}
        description={t('family.confirmRemove', { name: removingMember?.fullName ?? '' })}
        confirmLabel={t('common.delete')}
        tone="danger"
        loading={confirmBusy}
        onConfirm={confirmRemoveMember}
        onCancel={() => setRemovingMember(null)}
      />

      <ConfirmModal
        open={confirmLeaveOpen}
        title={t('family.leave')}
        description={t('family.confirmLeave')}
        confirmLabel={t('family.leave')}
        tone="warning"
        loading={confirmBusy}
        onConfirm={confirmLeaveFamily}
        onCancel={() => setConfirmLeaveOpen(false)}
      />

      <ConfirmModal
        open={confirmDisbandOpen}
        title={t('family.disbandTitle')}
        description={t('family.confirmDisband')}
        confirmLabel={t('family.disband')}
        tone="danger"
        requireConfirmText={detail?.name ?? ''}
        loading={confirmBusy}
        onConfirm={confirmDisbandFamily}
        onCancel={() => setConfirmDisbandOpen(false)}
      />
    </div>
  );
};
