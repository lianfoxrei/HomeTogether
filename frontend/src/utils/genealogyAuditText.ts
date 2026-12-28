import type { AuditLogItem } from '../services/heritageApi';

type Lang = 'vi' | 'en' | 'ja' | 'zh';

function resolveLang(lang: string): Lang {
  if (lang?.startsWith('en')) return 'en';
  if (lang?.startsWith('ja')) return 'ja';
  if (lang?.startsWith('zh')) return 'zh';
  return 'vi';
}

const TRASH_ENTITY_LABELS: Record<string, Record<Lang, string>> = {
  PERSON: { vi: 'Thành viên phả đồ', en: 'Tree member', ja: '家系図メンバー', zh: '族谱成员' },
  BRANCH: { vi: 'Chi nhánh phả đồ', en: 'Tree branch', ja: '家系の枝', zh: '族谱分支' },
  NOTE: { vi: 'Ghi chú', en: 'Note', ja: 'メモ', zh: '备注' },
  CATEGORY: { vi: 'Chuyên mục', en: 'Category', ja: 'カテゴリー', zh: '分类' },
  POST: { vi: 'Bài viết', en: 'Post', ja: '記事', zh: '文章' },
  EVENT: { vi: 'Sự kiện gia phả', en: 'Genealogy event', ja: '家系行事', zh: '家族活动' },
  ALBUM: { vi: 'Album ảnh', en: 'Photo album', ja: 'アルバム', zh: '相册' },
  LIBRARY_ITEM: { vi: 'Ảnh / Video', en: 'Photo / Video', ja: '写真・動画', zh: '照片/视频' },
};

export function formatTrashEntityLabel(entityType: string, lang: string): string {
  const l = resolveLang(lang);
  const key = (entityType || '').toUpperCase();
  return TRASH_ENTITY_LABELS[key]?.[l] || TRASH_ENTITY_LABELS.NOTE[l];
}

export interface HumanizedGenealogyLog {
  actor: string;
  sentence: string;
  tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'indigo';
}

function quote(detail: string | null | undefined, l: Lang): string {
  const clean = (detail || '').trim();
  if (!clean) return '';
  if (l === 'ja' || l === 'zh') return `「${clean}」`;
  return `"${clean}"`;
}

export function formatGenealogyAuditLog(log: AuditLogItem, lang: string): HumanizedGenealogyLog {
  const l = resolveLang(lang);
  const fallbackActor: Record<Lang, string> = {
    vi: 'Một thành viên',
    en: 'A member',
    ja: 'メンバー',
    zh: '一位成员',
  };
  const actor = (log.actorName || '').trim() || fallbackActor[l];
  const action = (log.action || '').toUpperCase();
  const q = quote(log.reason, l);
  const entityLabel = formatTrashEntityLabel(log.entityType || '', lang);

  const pick = (vi: string, en: string, ja: string, zh: string, tone: HumanizedGenealogyLog['tone']): HumanizedGenealogyLog => ({
    actor,
    sentence: l === 'en' ? en : l === 'ja' ? ja : l === 'zh' ? zh : vi,
    tone,
  });

  switch (action) {
    case 'GENEALOGY_CREATED':
      return pick(
        'vừa khởi tạo gia phả mới',
        'created this genealogy',
        'が家系図を作成しました',
        '创建了这份家谱',
        'emerald'
      );
    case 'GENEALOGY_PERSON_CREATED':
      return pick(
        q ? `vừa thêm ${q} vào phả đồ` : 'vừa thêm một thành viên mới vào phả đồ',
        q ? `added ${q} to the family tree` : 'added a new person to the family tree',
        q ? `が${q}を家系図に追加しました` : 'が家系図に新しいメンバーを追加しました',
        q ? `将${q}添加到了族谱` : '向族谱添加了新成员',
        'emerald'
      );
    case 'GENEALOGY_PERSON_UPDATED':
      return pick(
        q ? `vừa cập nhật thông tin của ${q}` : 'vừa cập nhật thông tin thành viên phả đồ',
        q ? `updated profile details for ${q}` : 'updated a family tree member profile',
        q ? `が${q}の情報を更新しました` : 'が家系図メンバーの情報を更新しました',
        q ? `更新了${q}的资料` : '更新了族谱成员资料',
        'sky'
      );
    case 'GENEALOGY_PERSON_DELETED':
      return pick(
        q ? `vừa xóa ${q} khỏi phả đồ (lưu trong thùng rác 30 ngày)` : 'vừa xóa một thành viên phả đồ (lưu trong thùng rác 30 ngày)',
        q ? `moved ${q} to trash (30 days)` : 'moved a tree member to trash (30 days)',
        q ? `が${q}をゴミ箱へ移動しました（30日間保管）` : 'がメンバーをゴミ箱へ移動しました（30日間保管）',
        q ? `将${q}移入了回收站（保留30天）` : '将一名族谱成员移入了回收站（保留30天）',
        'rose'
      );
    case 'GENEALOGY_BRANCH_DELETED':
      return pick(
        q ? `vừa xóa một chi nhánh phả đồ (${q}) vào thùng rác 30 ngày` : 'vừa xóa một chi nhánh phả đồ vào thùng rác 30 ngày',
        q ? `moved a family branch (${q}) to trash (30 days)` : 'moved a family branch to trash (30 days)',
        q ? `が家系の枝（${q}）をゴミ箱へ移動しました` : 'が家系の枝をゴミ箱へ移動しました',
        q ? `将一条族谱分支（${q}）移入了回收站` : '将一条族谱分支移入了回收站',
        'rose'
      );
    case 'GENEALOGY_RELATION_CREATED': {
      const isSpouse = (log.reason || '').toUpperCase().includes('SPOUSE');
      return isSpouse
        ? pick('vừa thêm mối quan hệ vợ/chồng trong phả đồ', 'linked a spouse relationship in the tree', 'が家系図に配偶者関係を追加しました', '在族谱中添加了配偶关系', 'indigo')
        : pick('vừa thêm mối quan hệ cha mẹ - con trong phả đồ', 'linked a parent-child relationship in the tree', 'が家系図に親子関係を追加しました', '在族谱中添加了亲子关系', 'indigo');
    }
    case 'GENEALOGY_CATEGORY_CREATED':
      return pick(
        q ? `vừa tạo chuyên mục ${q}` : 'vừa tạo một chuyên mục mới',
        q ? `created category ${q}` : 'created a new category',
        q ? `がカテゴリー${q}を作成しました` : 'が新しいカテゴリーを作成しました',
        q ? `创建了分类${q}` : '创建了新分类',
        'emerald'
      );
    case 'GENEALOGY_CATEGORY_UPDATED':
      return pick(
        q ? `vừa chỉnh sửa chuyên mục ${q}` : 'vừa chỉnh sửa một chuyên mục',
        q ? `updated category ${q}` : 'updated a category',
        q ? `がカテゴリー${q}を更新しました` : 'がカテゴリーを更新しました',
        q ? `修改了分类${q}` : '修改了分类',
        'sky'
      );
    case 'GENEALOGY_CATEGORY_DELETED':
      return pick(
        q ? `vừa chuyển chuyên mục ${q} vào thùng rác 30 ngày` : 'vừa chuyển một chuyên mục vào thùng rác 30 ngày',
        q ? `moved category ${q} to trash (30 days)` : 'moved a category to trash (30 days)',
        q ? `がカテゴリー${q}をゴミ箱へ移動しました` : 'がカテゴリーをゴミ箱へ移動しました',
        q ? `将分类${q}移入了回收站（保留30天）` : '将分类移入了回收站（保留30天）',
        'rose'
      );
    case 'GENEALOGY_POST_CREATED':
      return pick(
        q ? `vừa đăng bài viết ${q}` : 'vừa đăng một bài viết mới',
        q ? `published post ${q}` : 'published a new post',
        q ? `が記事${q}を投稿しました` : 'が新しい記事を投稿しました',
        q ? `发布了文章${q}` : '发布了新文章',
        'emerald'
      );
    case 'GENEALOGY_POST_UPDATED':
      return pick(
        q ? `vừa chỉnh sửa bài viết ${q}` : 'vừa chỉnh sửa một bài viết',
        q ? `updated post ${q}` : 'updated a post',
        q ? `が記事${q}を編集しました` : 'が記事を編集しました',
        q ? `编辑了文章${q}` : '编辑了文章',
        'sky'
      );
    case 'GENEALOGY_POST_DELETED':
      return pick(
        q ? `vừa xóa bài viết ${q} (lưu trong thùng rác 30 ngày)` : 'vừa xóa một bài viết vào thùng rác 30 ngày',
        q ? `moved post ${q} to trash (30 days)` : 'moved a post to trash (30 days)',
        q ? `が記事${q}をゴミ箱へ移動しました` : 'が記事をゴミ箱へ移動しました',
        q ? `将文章${q}移入了回收站（保留30天）` : '将文章移入了回收站（保留30天）',
        'rose'
      );
    case 'GENEALOGY_EVENT_CREATED':
      return pick(
        q ? `vừa thêm sự kiện ${q} vào gia phả` : 'vừa thêm một sự kiện mới vào gia phả',
        q ? `added event ${q} to the genealogy` : 'added a new genealogy event',
        q ? `が行事${q}を家系図に追加しました` : 'が新しい行事を追加しました',
        q ? `向家谱添加了活动${q}` : '添加了新的家族活动',
        'emerald'
      );
    case 'GENEALOGY_EVENT_UPDATED':
      return pick(
        q ? `vừa cập nhật sự kiện ${q}` : 'vừa cập nhật một sự kiện gia phả',
        q ? `updated event ${q}` : 'updated a genealogy event',
        q ? `が行事${q}を更新しました` : 'が行事を更新しました',
        q ? `更新了活动${q}` : '更新了家族活动',
        'sky'
      );
    case 'GENEALOGY_EVENT_DELETED':
      return pick(
        q ? `vừa xóa sự kiện ${q} (lưu trong thùng rác 30 ngày)` : 'vừa xóa một sự kiện vào thùng rác 30 ngày',
        q ? `moved event ${q} to trash (30 days)` : 'moved an event to trash (30 days)',
        q ? `が行事${q}をゴミ箱へ移動しました` : 'が行事をゴミ箱へ移動しました',
        q ? `将活动${q}移入了回收站（保留30天）` : '将家族活动移入了回收站（保留30天）',
        'rose'
      );
    case 'GENEALOGY_ALBUM_CREATED':
      return pick(
        q ? `vừa thêm album ${q} vào thư viện gia phả` : 'vừa tạo một album ảnh mới',
        q ? `created album ${q} in the library` : 'created a new photo album',
        q ? `がアルバム${q}をギャラリーに追加しました` : 'が新しいアルバムを作成しました',
        q ? `向图库添加了相册${q}` : '创建了新相册',
        'emerald'
      );
    case 'GENEALOGY_ALBUM_UPDATED':
      return pick(
        q ? `vừa chỉnh sửa album ${q}` : 'vừa chỉnh sửa một album ảnh',
        q ? `updated album ${q}` : 'updated a photo album',
        q ? `がアルバム${q}を更新しました` : 'がアルバムを更新しました',
        q ? `编辑了相册${q}` : '编辑了相册',
        'sky'
      );
    case 'GENEALOGY_ALBUM_DELETED':
      return pick(
        q ? `vừa xóa album ${q} (lưu trong thùng rác 30 ngày)` : 'vừa xóa một album ảnh vào thùng rác 30 ngày',
        q ? `moved album ${q} to trash (30 days)` : 'moved an album to trash (30 days)',
        q ? `がアルバム${q}をゴミ箱へ移動しました` : 'がアルバムをゴミ箱へ移動しました',
        q ? `将相册${q}移入了回收站（保留30天）` : '将相册移入了回收站（保留30天）',
        'rose'
      );
    case 'GENEALOGY_LIBRARY_UPLOADED':
      return pick(
        q ? `vừa thêm ảnh/video ${q} vào thư viện` : 'vừa tải ảnh/video mới lên thư viện',
        q ? `added media ${q} to the library` : 'uploaded new media to the library',
        q ? `が写真・動画${q}をギャラリーに追加しました` : 'が新しい写真・動画を追加しました',
        q ? `向图库上传了照片/视频${q}` : '向图库上传了新照片/视频',
        'emerald'
      );
    case 'GENEALOGY_LIBRARY_UPDATED':
      return pick(
        q ? `vừa cập nhật ảnh/video ${q}` : 'vừa cập nhật thông tin ảnh/video',
        q ? `updated media ${q}` : 'updated a library item',
        q ? `が写真・動画${q}を更新しました` : 'が写真・動画を更新しました',
        q ? `更新了照片/视频${q}` : '更新了图库内容',
        'sky'
      );
    case 'GENEALOGY_LIBRARY_DELETED':
      return pick(
        q ? `vừa xóa ảnh/video ${q} (lưu trong thùng rác 30 ngày)` : 'vừa xóa một ảnh/video vào thùng rác 30 ngày',
        q ? `moved media ${q} to trash (30 days)` : 'moved a media item to trash (30 days)',
        q ? `が写真・動画${q}をゴミ箱へ移動しました` : 'が写真・動画をゴミ箱へ移動しました',
        q ? `将照片/视频${q}移入了回收站（保留30天）` : '将照片/视频移入了回收站（保留30天）',
        'rose'
      );
    case 'GENEALOGY_TRASH_RESTORED':
      return pick(
        q ? `vừa khôi phục ${entityLabel.toLowerCase()} ${q} từ thùng rác` : `vừa khôi phục một ${entityLabel.toLowerCase()} từ thùng rác`,
        q ? `restored ${entityLabel.toLowerCase()} ${q} from trash` : `restored a ${entityLabel.toLowerCase()} from trash`,
        q ? `がゴミ箱から${entityLabel}${q}を復元しました` : `がゴミ箱から${entityLabel}を復元しました`,
        q ? `从回收站恢复了${entityLabel}${q}` : `从回收站恢复了一项${entityLabel}`,
        'emerald'
      );
    case 'GENEALOGY_TRASH_PURGED':
      return pick(
        q ? `vừa xóa vĩnh viễn ${entityLabel.toLowerCase()} ${q} khỏi thùng rác` : `vừa xóa vĩnh viễn một ${entityLabel.toLowerCase()} khỏi thùng rác`,
        q ? `permanently deleted ${entityLabel.toLowerCase()} ${q}` : `permanently deleted a ${entityLabel.toLowerCase()}`,
        q ? `が${entityLabel}${q}を完全に削除しました` : `が${entityLabel}を完全に削除しました`,
        q ? `永久删除了${entityLabel}${q}` : `永久删除了一项${entityLabel}`,
        'rose'
      );
    case 'GENEALOGY_FAMILY_LINKED':
      return pick(
        q ? `vừa duyệt liên kết thêm một gia đình (${q}) vào gia phả` : 'vừa liên kết thêm một gia đình vào gia phả',
        q ? `linked a family (${q}) to the genealogy` : 'linked a family to the genealogy',
        q ? `が家族（${q}）を家系図に連携しました` : 'が家族を家系図に連携しました',
        q ? `批准了一个家庭（${q}）加入家谱` : '批准了一个家庭加入家谱',
        'emerald'
      );
    case 'GENEALOGY_LINK_REQUESTED':
      return pick(
        q ? `vừa gửi yêu cầu tham gia gia phả (${q})` : 'vừa gửi yêu cầu liên kết gia đình vào gia phả',
        q ? `requested to join the genealogy (${q})` : 'requested to link a family to the genealogy',
        q ? `が家系図への参加を申請しました（${q}）` : 'が家系図への参加を申請しました',
        q ? `提交了加入家谱的申请（${q}）` : '提交了加入家谱的申请',
        'amber'
      );
    case 'GENEALOGY_FAMILY_UNLINKED':
    case 'DISCONNECTED':
      return pick(
        'vừa gỡ liên kết một gia đình khỏi gia phả',
        'unlinked a family from the genealogy',
        'が家系図から家族の連携を解除しました',
        '解除了一个家庭与家谱的关联',
        'amber'
      );
    case 'GENEALOGY_INVITE_CODE_CREATED':
      return pick(
        'vừa tạo mã mời tham gia gia phả mới',
        'generated a new genealogy invite code',
        'が新しい家系図招待コードを発行しました',
        '生成了新的家谱邀请码',
        'indigo'
      );
    case 'GENEALOGY_INVITE_CODE_REVOKED':
      return pick(
        'vừa thu hồi một mã mời gia phả',
        'revoked a genealogy invite code',
        'が家系図招待コードを無効にしました',
        '撤销了一个家谱邀请码',
        'amber'
      );
    case 'GENEALOGY_INVITATION_SENT':
      return pick(
        q ? `vừa gửi lời mời gia đình ${q} tham gia gia phả` : 'vừa gửi lời mời gia đình tham gia gia phả',
        q ? `invited family ${q} to join the genealogy` : 'invited a family to join the genealogy',
        q ? `が家族${q}を家系図に招待しました` : 'が家族を家系図に招待しました',
        q ? `邀请家庭${q}加入家谱` : '邀请了一个家庭加入家谱',
        'indigo'
      );
    case 'GENEALOGY_VOTE_OPENED':
      return pick(
        'vừa mở một cuộc biểu quyết mới trong gia phả',
        'opened a new genealogy vote',
        'が新しい投票を開始しました',
        '发起了一项新的家谱投票',
        'amber'
      );
    case 'GENEALOGY_VOTE_CAST': {
      const yes = (log.reason || '').toUpperCase() === 'YES';
      return yes
        ? pick('vừa bỏ phiếu Đồng ý trong cuộc biểu quyết', 'voted Yes in a genealogy vote', 'が投票で「賛成」に投票しました', '在投票中投了赞成票', 'emerald')
        : pick('vừa bỏ phiếu Không đồng ý trong cuộc biểu quyết', 'voted No in a genealogy vote', 'が投票で「反対」に投票しました', '在投票中投了反对票', 'rose');
    }
    case 'GENEALOGY_DISBANDED':
      return pick(
        'vừa hoàn tất giải thể gia phả theo kết quả biểu quyết',
        'disbanded the genealogy following vote results',
        'が投票結果に基づき家系図を解散しました',
        '根据投票结果解散了家谱',
        'rose'
      );
    case 'GENEALOGY_OWNER_TRANSFERRED':
      return pick(
        q ? `vừa chuyển quyền Chủ gia phả (${q})` : 'vừa chuyển quyền Chủ gia phả cho thành viên khác',
        q ? `transferred Genealogy ownership (${q})` : 'transferred Genealogy ownership to another member',
        q ? `が家系図のオーナー権限を移譲しました（${q}）` : 'が家系図のオーナー権限を移譲しました',
        q ? `移交了家谱所有者权限（${q}）` : '将家谱所有者权限移交给了其他成员',
        'amber'
      );
    default:
      return pick(
        q ? `vừa thực hiện thay đổi: ${q}` : 'vừa cập nhật dữ liệu trong gia phả',
        q ? `made an update: ${q}` : 'updated genealogy information',
        q ? `が更新を行いました：${q}` : 'が家系図の情報を更新しました',
        q ? `进行了更新：${q}` : '更新了家谱信息',
        'sky'
      );
  }
}
