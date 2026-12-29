import i18n from '../i18n';

export interface LocalizedNotification {
  title: string;
  content: string;
}

const quoted = (s: string): string[] => {
  const out: string[] = [];
  const rx = /"([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(s)) !== null) out.push(m[1]);
  return out;
};

export function localizeNotification(n: {
  type?: string | null;
  title?: string | null;
  content?: string | null;
}): LocalizedNotification {
  const title = n.title || '';
  const content = n.content || '';
  const lang = (i18n.language || 'vi').toLowerCase();
  if (lang.startsWith('vi')) {
    return { title, content };
  }

  const t = i18n.t.bind(i18n);
  const type = (n.type || '').toUpperCase();
  const q = quoted(content);

  switch (type) {
    case 'SECURITY_PASSWORD_CHANGED':
      return {
        title: t('notifMsgs.securityPasswordChangedTitle'),
        content: t('notifMsgs.securityPasswordChangedBody'),
      };

    case 'SECURITY_NEW_DEVICE':
      return {
        title: t('notifMsgs.securityNewDeviceTitle'),
        content: t('notifMsgs.securityNewDeviceBody', { detail: content }),
      };

    case 'FAMILY_INVITATION': {
      const inviter = content.split(/\s+mời bạn/i)[0]?.trim() || '';
      return {
        title: t('notifMsgs.familyInvitationTitle'),
        content: t('notifMsgs.familyInvitationBody', { inviter, family: q[0] || '' }),
      };
    }

    case 'FAMILY_MEMBER_JOINED': {
      const member = content.split(/\s+vừa chấp nhận/i)[0]?.trim() || '';
      return {
        title: t('notifMsgs.familyMemberJoinedTitle'),
        content: t('notifMsgs.familyMemberJoinedBody', { member, family: q[0] || '' }),
      };
    }

    case 'FAMILY_JOIN_REQUEST': {
      const member = content.split(/\s+vừa xin tham gia/i)[0]?.trim() || '';
      return {
        title: t('notifMsgs.familyJoinRequestTitle'),
        content: t('notifMsgs.familyJoinRequestBody', { member, family: q[0] || '' }),
      };
    }

    case 'FAMILY_ROLE_CHANGED': {
      if (/Quản trị viên/i.test(title)) {
        return {
          title: t('notifMsgs.familyRoleAdminTitle'),
          content: t('notifMsgs.familyRoleAdminBody', { family: q[0] || '' }),
        };
      }
      if (/Chủ gia đình/i.test(title)) {
        return {
          title: t('notifMsgs.familyRoleOwnerTitle'),
          content: t('notifMsgs.familyRoleOwnerBody', { family: q[0] || '' }),
        };
      }
      const roleMatch = content.match(/từ\s+(\w+)\s+sang\s+(\w+)/i);
      return {
        title: t('notifMsgs.familyRoleChangedTitle'),
        content: t('notifMsgs.familyRoleChangedBody', {
          family: q[0] || '',
          from: roleMatch?.[1] || '',
          to: roleMatch?.[2] || '',
        }),
      };
    }

    case 'FAMILY_MEMBER_LEFT': {
      const member = content.split(/\s+vừa rời khỏi/i)[0]?.trim() || '';
      return {
        title: t('notifMsgs.familyMemberLeftTitle'),
        content: t('notifMsgs.familyMemberLeftBody', { member, family: q[0] || '' }),
      };
    }

    case 'FINANCE_LARGE_TX_MODIFIED': {
      const isDeleted = /vừa bị xóa|vừa xóa/i.test(title + ' ' + content);
      const actor = content.split(/\s+vừa\s+(xóa|chỉnh sửa|cập nhật)/i)[0]?.trim() || '';
      const amtMatch = content.match(/\(([^)]+)\)/);
      return {
        title: isDeleted
          ? t('notifMsgs.financeTxDeletedTitle')
          : t('notifMsgs.financeTxUpdatedTitle'),
        content: isDeleted
          ? t('notifMsgs.financeTxDeletedBody', { actor, title: q[0] || '', amount: amtMatch?.[1] || '' })
          : t('notifMsgs.financeTxUpdatedBody', { actor, title: q[0] || '', amount: amtMatch?.[1] || '' }),
      };
    }

    case 'FINANCE_BUDGET_UPDATED': {
      const actor = content.split(/\s+vừa cập nhật/i)[0]?.trim() || '';
      const amtMatch = content.match(/thành\s+([^.]+)\.?$/i);
      return {
        title: t('notifMsgs.financeBudgetUpdatedTitle'),
        content: t('notifMsgs.financeBudgetUpdatedBody', {
          actor,
          budget: q[0] || '',
          amount: amtMatch?.[1]?.trim() || '',
        }),
      };
    }

    case 'FINANCE_BUDGET_EXCEEDED': {
      const pctMatch = title.match(/\(([^)]+)\)/);
      const spentMatch = content.match(/đã chi\s+([^/]+)\/\s*([^.]+)\.?/i);
      return {
        title: t('notifMsgs.financeBudgetExceededTitle', { pct: pctMatch?.[1] || '100%' }),
        content: t('notifMsgs.financeBudgetExceededBody', {
          budget: q[0] || '',
          spent: spentMatch?.[1]?.trim() || '',
          limit: spentMatch?.[2]?.trim() || '',
        }),
      };
    }

    case 'FINANCE_BUDGET_80': {
      const pctMatch = title.match(/\(([^)]+)\)/);
      const spentMatch = content.match(/đã sử dụng\s+([^/]+)\/\s*([^(]+)/i);
      const warnMatch = content.match(/(\d+)%/);
      return {
        title: t('notifMsgs.financeBudgetNearTitle', { pct: pctMatch?.[1] || '80%' }),
        content: t('notifMsgs.financeBudgetNearBody', {
          budget: q[0] || '',
          spent: spentMatch?.[1]?.trim() || '',
          limit: spentMatch?.[2]?.trim() || '',
          threshold: warnMatch?.[1] || '80',
        }),
      };
    }

    case 'FINANCE_BUDGET_ENDING':
      return {
        title: t('notifMsgs.financeBudgetEndingTitle'),
        content: t('notifMsgs.financeBudgetEndingBody', { budget: q[0] || '' }),
      };

    case 'FINANCE_MONTH_END_REMINDER':
      return {
        title: t('notifMsgs.financeMonthEndTitle'),
        content: t('notifMsgs.financeMonthEndBody'),
      };

    case 'SAVINGS_CONTRIBUTION': {
      const actor = content.split(/\s+vừa đóng góp/i)[0]?.trim() || '';
      const amtMatch = content.match(/đóng góp\s+(.+?)\s+vào mục tiêu/i);
      return {
        title: t('notifMsgs.savingsContributionTitle'),
        content: t('notifMsgs.savingsContributionBody', {
          actor,
          amount: amtMatch?.[1]?.trim() || '',
          goal: q[0] || '',
        }),
      };
    }

    case 'SAVINGS_GOAL_100': {
      const amtMatch = content.match(/\(([^)]+)\)/);
      return {
        title: t('notifMsgs.savingsGoal100Title'),
        content: t('notifMsgs.savingsGoal100Body', { goal: q[0] || '', amount: amtMatch?.[1] || '' }),
      };
    }

    case 'SAVINGS_GOAL_50': {
      const pctMatch = content.match(/(\d+)%/);
      return {
        title: t('notifMsgs.savingsGoal50Title'),
        content: t('notifMsgs.savingsGoal50Body', { goal: q[0] || '', pct: pctMatch?.[1] || '50' }),
      };
    }

    case 'GENEALOGY_REP_CHANGE':
      return {
        title: t('notifMsgs.genealogyRepChangeTitle'),
        content: t('notifMsgs.genealogyRepChangeBody'),
      };

    case 'GENEALOGY_OWNER_TRANSFERRED':
      return {
        title: t('notifMsgs.genealogyOwnerTransferredTitle'),
        content: t('notifMsgs.genealogyOwnerTransferredBody', { genealogy: q[0] || '' }),
      };

    case 'GENEALOGY_INVITATION':
      return {
        title: t('notifMsgs.genealogyInvitationTitle'),
        content: t('notifMsgs.genealogyInvitationBody', { family: q[0] || '', genealogy: q[1] || '' }),
      };

    case 'GENEALOGY_VOTE_OPENED':
      return {
        title: t('notifMsgs.genealogyVoteOpenedTitle'),
        content: t('notifMsgs.genealogyVoteOpenedBody', { genealogy: q[0] || '' }),
      };

    case 'GENEALOGY_VOTE_CLOSED': {
      const counts = content.match(/\((\d+)\s+đồng ý\s*\/\s*(\d+)/i);
      const passed = /thông qua|được chấp thuận|approved|passed/i.test(title);
      return {
        title: passed
          ? t('notifMsgs.genealogyVoteClosedPassedTitle')
          : t('notifMsgs.genealogyVoteClosedRejectedTitle'),
        content: t('notifMsgs.genealogyVoteClosedBody', {
          genealogy: q[1] || q[0] || '',
          yes: counts?.[1] || '0',
          no: counts?.[2] || '0',
        }),
      };
    }

    case 'GENEALOGY_VOTE_REMINDER_24H':
      return {
        title: t('notifMsgs.genealogyVoteReminderTitle'),
        content: t('notifMsgs.genealogyVoteReminderBody'),
      };

    case 'GENEALOGY_SUCCESSION_REMINDER': {
      const daysMatch = (title + ' ' + content).match(/(\d+)\s*ngày/i);
      return {
        title: t('notifMsgs.genealogySuccessionReminderTitle', { days: daysMatch?.[1] || '75' }),
        content: t('notifMsgs.genealogySuccessionReminderBody', {
          days: daysMatch?.[1] || '75',
          genealogy: q[0] || '',
        }),
      };
    }

    case 'GENEALOGY_SUCCESSION_COMPLETED':
      return {
        title: t('notifMsgs.genealogySuccessionCompletedTitle'),
        content: t('notifMsgs.genealogySuccessionCompletedBody', { genealogy: q[0] || '' }),
      };

    case 'MEMORY_CREATED': {
      const author = content.split(/\s+vừa đăng/i)[0]?.trim() || '';
      return {
        title: t('notifMsgs.memoryCreatedTitle'),
        content: t('notifMsgs.memoryCreatedBody', { author, title: q[0] || '' }),
      };
    }

    case 'MEMORY_ALBUM_CREATED': {
      const author = content.split(/\s+vừa tạo/i)[0]?.trim() || '';
      return {
        title: t('notifMsgs.memoryAlbumCreatedTitle'),
        content: t('notifMsgs.memoryAlbumCreatedBody', { author, title: q[0] || '' }),
      };
    }

    case 'TASK_DAILY_DIGEST':
      return {
        title: t('notifMsgs.taskDailyDigestTitle'),
        content: t('notifMsgs.taskDailyDigestBody'),
      };

    case 'EVENT_REMINDER_3D':
    case 'EVENT_REMINDER_TODAY': {
      const evName = title.includes(':') ? title.split(':').slice(1).join(':').trim() : title;
      const isToday = type === 'EVENT_REMINDER_TODAY';
      return {
        title: isToday
          ? t('notifMsgs.eventReminderTodayTitle', { title: evName })
          : t('notifMsgs.eventReminder3dTitle', { title: evName }),
        content: isToday
          ? t('notifMsgs.eventReminderTodayBody', { title: evName })
          : t('notifMsgs.eventReminder3dBody', { title: evName }),
      };
    }

    case 'BIRTHDAY_REMINDER_3D':
    case 'BIRTHDAY_TODAY': {
      const isToday = type === 'BIRTHDAY_TODAY';
      const nameMatch = (title + ' ' + content).match(/sinh nhật(?:\s+của)?\s+([^🎂.!(\n]+)/i);
      const person = nameMatch?.[1]?.trim() || '';
      return {
        title: isToday
          ? t('notifMsgs.birthdayTodayTitle', { name: person })
          : t('notifMsgs.birthday3dTitle', { name: person }),
        content: isToday
          ? t('notifMsgs.birthdayTodayBody', { name: person })
          : t('notifMsgs.birthday3dBody', { name: person }),
      };
    }

    case 'TRASH_EXPIRING_SOON': {
      const daysMatch = content.match(/sau\s+(\d+)\s+ngày/i);
      if (q[0]) {
        return {
          title: t('notifMsgs.trashGoalExpiringTitle'),
          content: t('notifMsgs.trashGoalExpiringBody', { name: q[0] }),
        };
      }
      return {
        title: t('notifMsgs.trashExpiringTitle'),
        content: t('notifMsgs.trashExpiringBody', { days: daysMatch?.[1] || '3' }),
      };
    }

    default:
      return { title, content };
  }
}
