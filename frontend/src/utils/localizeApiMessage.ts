import i18n from '../i18n';

const RULES: Array<{ test: RegExp; key: string }> = [
  // Auth & Security
  { test: /invalid email or password/i, key: 'apiErrors.invalidCredentials' },
  { test: /email is already registered/i, key: 'apiErrors.emailAlreadyRegistered' },
  { test: /verify your email/i, key: 'apiErrors.emailNotVerified' },
  { test: /email is already verified/i, key: 'apiErrors.emailAlreadyVerified' },
  { test: /invalid or expired.*(code|otp|token)/i, key: 'apiErrors.invalidOrExpiredOtp' },
  { test: /account is locked.*contact.*administrator/i, key: 'apiErrors.accountLockedContactAdmin' },
  { test: /too many.*attempts|temporarily locked|account is locked/i, key: 'apiErrors.accountLocked' },
  { test: /primary administrator accounts cannot/i, key: 'apiErrors.superAdminProtected' },
  { test: /administrator accounts cannot be locked/i, key: 'apiErrors.adminCannotBeLocked' },
  { test: /only the creator of this genealogy can open/i, key: 'apiErrors.onlyGenealogyCreatorDelete' },
  { test: /wait before requesting|cooldown|too many requests/i, key: 'apiErrors.rateLimited' },
  { test: /current password is incorrect/i, key: 'apiErrors.wrongCurrentPassword' },
  { test: /password.*(set|required).*unlink|cannot unlink google/i, key: 'apiErrors.cannotUnlinkGoogle' },
  { test: /google.*already linked/i, key: 'apiErrors.googleAlreadyLinked' },
  { test: /google.*not configured/i, key: 'apiErrors.googleNotConfigured' },
  { test: /invalid google/i, key: 'apiErrors.invalidGoogleToken' },
  { test: /authentication required|unauthorized/i, key: 'apiErrors.unauthorized' },

  // Profile & Username
  { test: /username.*already taken|username.*exists/i, key: 'apiErrors.usernameTaken' },
  { test: /username.*30 day|once every 30/i, key: 'apiErrors.usernameCooldown' },
  { test: /user not found/i, key: 'apiErrors.userNotFound' },

  // Family & Invitations
  { test: /not a member of this family/i, key: 'apiErrors.notFamilyMember' },
  { test: /only family owner or admin/i, key: 'apiErrors.familyAdminRequired' },
  { test: /only family owner/i, key: 'apiErrors.familyOwnerRequired' },
  { test: /already a member/i, key: 'apiErrors.alreadyMember' },
  { test: /transfer.*owner.*before leaving|owner cannot leave/i, key: 'apiErrors.ownerCannotLeave' },
  { test: /invite.*expired|invalid invite|link.*revoked|max uses/i, key: 'apiErrors.invalidInvite' },

  // Finance
  { test: /ended budgets cannot/i, key: 'apiErrors.budgetEndedReadOnly' },
  { test: /cannot change start date of a running budget/i, key: 'apiErrors.budgetStartLocked' },
  { test: /only active budgets can be/i, key: 'apiErrors.activeBudgetOnly' },
  { test: /budget.*already overlaps/i, key: 'apiErrors.budgetOverlap' },
  { test: /members can only edit or delete their own transactions within 24 hours/i, key: 'apiErrors.txEditExpired' },
  { test: /within 24 hours/i, key: 'apiErrors.contributionEditExpired' },
  { test: /system categories cannot be/i, key: 'apiErrors.systemCategoryProtected' },
  { test: /category with this name already exists/i, key: 'apiErrors.categoryDuplicateName' },
  { test: /still referenced by transactions or budgets/i, key: 'apiErrors.categoryInUsePermanentDelete' },
  { test: /original category no longer exists|replacement category/i, key: 'apiErrors.txReplacementCategoryRequired' },
  { test: /category not found/i, key: 'apiErrors.categoryNotFound' },
  { test: /amount must be/i, key: 'apiErrors.invalidAmount' },

  // Memories & Media
  { test: /only the memory creator/i, key: 'apiErrors.memoryCreatorOnly' },
  { test: /file size exceeds|payload too large/i, key: 'apiErrors.fileTooLarge' },
  { test: /unsupported file type/i, key: 'apiErrors.unsupportedFileType' },
  { test: /cloudinary|failed to upload media/i, key: 'apiErrors.mediaUploadFailed' },

  // Genealogy & Voting
  { test: /only_new_unlinked_member/i, key: 'apiErrors.genealogyOnlyNewMember' },
  { test: /same_or_higher_generation_parent/i, key: 'apiErrors.genealogyInvalidGenerationParent' },
  { test: /different_generation_spouse/i, key: 'apiErrors.genealogyInvalidGenerationSpouse' },
  { test: /cycle|own ancestor|cannot be.*parent of/i, key: 'apiErrors.genealogyCycle' },
  { test: /cannot.*same person|merge a person into themselves/i, key: 'apiErrors.samePersonError' },
  { test: /already cast|already voted/i, key: 'apiErrors.alreadyVoted' },
  { test: /vote.*not open|vote.*closed/i, key: 'apiErrors.voteClosed' },
  { test: /only genealogy owner or admin|cannot delete/i, key: 'apiErrors.genealogyAdminRequired' },
  { test: /only the current genealogy owner/i, key: 'apiErrors.genealogyOwnerRequired' },
  { test: /viewers cannot/i, key: 'apiErrors.viewerReadOnly' },
  { test: /do not have access|forbidden/i, key: 'apiErrors.forbidden' },
  { test: /not found/i, key: 'apiErrors.notFound' },

  // Network / Generic
  { test: /^failed to fetch$|^networkerror|network request failed/i, key: 'apiErrors.network' },
  { test: /^http 5\d\d/i, key: 'apiErrors.serverError' },
  { test: /^http 403/i, key: 'apiErrors.forbidden' },
  { test: /^http 404/i, key: 'apiErrors.notFound' },
  { test: /^http 4\d\d/i, key: 'apiErrors.badRequest' },
];

export function localizeApiMessage(raw: string | undefined | null): string {
  if (!raw || !raw.trim()) {
    return i18n.t('apiErrors.generic');
  }
  const msg = raw.trim();
  const birthOrderDupMatch = msg.match(/^BIRTH_ORDER_DUPLICATE:(\d+)$/);
  if (birthOrderDupMatch) {
    return i18n.t('apiErrors.birthOrderDuplicate', { n: Number(birthOrderDupMatch[1]) });
  }
  const catInUseMatch = msg.match(/^CATEGORY_IN_USE:(\d+):(\d+)$/);
  if (catInUseMatch) {
    const txCount = Number(catInUseMatch[1]);
    const budgetCount = Number(catInUseMatch[2]);
    if (txCount > 0 && budgetCount > 0) {
      return i18n.t('apiErrors.categoryInUseBoth', { txCount, budgetCount });
    }
    if (txCount > 0) {
      return i18n.t('apiErrors.categoryInUseTxOnly', { count: txCount });
    }
    return i18n.t('apiErrors.categoryInUseBudgetOnly', { count: budgetCount });
  }
  for (const rule of RULES) {
    if (rule.test.test(msg)) {
      const translated = i18n.t(rule.key);
      if (translated && translated !== rule.key) {
        return translated;
      }
    }
  }
  return msg;
}
