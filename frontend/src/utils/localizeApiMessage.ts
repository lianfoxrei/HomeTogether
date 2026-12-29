import i18n from '../i18n';

const RULES: Array<{ test: RegExp; key: string }> = [
  // Auth & Security
  { test: /invalid email or password/i, key: 'apiErrors.invalidCredentials' },
  { test: /account with this email already exists.*link google/i, key: 'apiErrors.emailExistsLinkGoogle' },
  { test: /email is already registered/i, key: 'apiErrors.emailAlreadyRegistered' },
  { test: /verify your email/i, key: 'apiErrors.emailNotVerified' },
  { test: /email is already verified/i, key: 'apiErrors.emailAlreadyVerified' },
  { test: /reset code is invalid or expired|verification code has expired|invalid or expired.*(code|otp|token)/i, key: 'apiErrors.invalidOrExpiredOtp' },
  { test: /session has expired or been revoked/i, key: 'apiErrors.sessionExpired' },
  { test: /account is locked.*contact.*administrator/i, key: 'apiErrors.accountLockedContactAdmin' },
  { test: /too many.*attempts|temporarily locked|account is locked/i, key: 'apiErrors.accountLocked' },
  { test: /does not have system administrator|system administrator access required/i, key: 'apiErrors.adminAccessRequired' },
  { test: /only a primary administrator can demote/i, key: 'apiErrors.primaryAdminOnly' },
  { test: /primary administrator accounts cannot/i, key: 'apiErrors.superAdminProtected' },
  { test: /administrator accounts cannot be locked/i, key: 'apiErrors.adminCannotBeLocked' },
  { test: /cannot change your own account status/i, key: 'apiErrors.cannotChangeOwnStatus' },
  { test: /cannot change your own administrator role/i, key: 'apiErrors.cannotChangeOwnRole' },
  { test: /only the creator of this genealogy can open/i, key: 'apiErrors.onlyGenealogyCreatorDelete' },
  { test: /wait 60 seconds|wait before requesting|cooldown|too many requests/i, key: 'apiErrors.rateLimited' },
  { test: /current password is incorrect/i, key: 'apiErrors.wrongCurrentPassword' },
  { test: /set a password before unlinking|password.*(set|required).*unlink|cannot unlink google/i, key: 'apiErrors.cannotUnlinkGoogle' },
  { test: /no linked google account found/i, key: 'apiErrors.noLinkedGoogle' },
  { test: /already linked to a google|google.*already linked/i, key: 'apiErrors.googleAlreadyLinked' },
  { test: /google.*not configured/i, key: 'apiErrors.googleNotConfigured' },
  { test: /invalid google|google id token verification failed|unable to verify google/i, key: 'apiErrors.invalidGoogleToken' },
  { test: /Chưa cấu hình dịch vụ gửi email OTP/i, key: 'apiErrors.smtpNotConfigured' },
  { test: /Không thể gửi email OTP/i, key: 'apiErrors.smtpSendFailed' },
  { test: /authentication required|unauthorized/i, key: 'apiErrors.unauthorized' },

  // Profile & Username
  { test: /username.*already taken|username.*exists/i, key: 'apiErrors.usernameTaken' },
  { test: /username.*30 day|once every 30/i, key: 'apiErrors.usernameCooldown' },
  { test: /username is required/i, key: 'apiErrors.usernameRequired' },
  { test: /username must be 3-30/i, key: 'apiErrors.usernameFormatInvalid' },
  { test: /no user found with that username|user not found/i, key: 'apiErrors.userNotFound' },
  { test: /invalid phone number format/i, key: 'apiErrors.invalidPhone' },

  // AI Assistant
  { test: /only query data for your active family/i, key: 'apiErrors.aiActiveFamilyOnly' },

  // Family & Invitations
  { test: /not a member of this family/i, key: 'apiErrors.notFamilyMember' },
  { test: /family is no longer active/i, key: 'apiErrors.familyInactive' },
  { test: /family title cannot exceed/i, key: 'apiErrors.familyTitleTooLong' },
  { test: /only (family )?owner or admin/i, key: 'apiErrors.familyAdminRequired' },
  { test: /only (the )?(family )?owner can|only family owner/i, key: 'apiErrors.familyOwnerRequired' },
  { test: /only the current admin can transfer/i, key: 'apiErrors.onlyCurrentAdminTransfer' },
  { test: /each family can have at most one admin/i, key: 'apiErrors.oneAdminLimit' },
  { test: /cannot downgrade owner or admin/i, key: 'apiErrors.cannotDowngradeAdmin' },
  { test: /cannot remove the owner/i, key: 'apiErrors.cannotRemoveOwner' },
  { test: /use transfer-ownership to change owner/i, key: 'apiErrors.useTransferOwnership' },
  { test: /you already hold the admin role|you are already the owner/i, key: 'apiErrors.alreadyHoldRole' },
  { test: /already a member/i, key: 'apiErrors.alreadyMember' },
  { test: /transfer.*owner.*before leaving|owner cannot leave/i, key: 'apiErrors.ownerCannotLeave' },
  { test: /this invitation was sent to a different account/i, key: 'apiErrors.invitationWrongAccount' },
  { test: /join request has already been processed|link request already processed/i, key: 'apiErrors.requestAlreadyProcessed' },
  { test: /provide either email or username/i, key: 'apiErrors.emailOrUsernameOnly' },
  { test: /role must be member or viewer/i, key: 'apiErrors.invalidMemberRole' },
  { test: /invitation has expired|invitation is no longer active|invite.*expired|invalid.*invite|link.*revoked|max uses|usage limit/i, key: 'apiErrors.invalidInvite' },
  { test: /invite code is required/i, key: 'apiErrors.inviteCodeRequired' },
  { test: /must be an active member of this family/i, key: 'apiErrors.mustBeActiveFamilyMember' },

  // Finance
  { test: /ended budgets cannot/i, key: 'apiErrors.budgetEndedReadOnly' },
  { test: /cannot change start date of a running budget/i, key: 'apiErrors.budgetStartLocked' },
  { test: /only active budgets can be/i, key: 'apiErrors.activeBudgetOnly' },
  { test: /budget.*already overlaps/i, key: 'apiErrors.budgetOverlap' },
  { test: /members can only edit or delete their own transactions within 24 hours/i, key: 'apiErrors.txEditExpired' },
  { test: /within 24 hours/i, key: 'apiErrors.contributionEditExpired' },
  { test: /system categories cannot be/i, key: 'apiErrors.systemCategoryProtected' },
  { test: /only custom categories belonging to this family/i, key: 'apiErrors.customCategoryOnly' },
  { test: /category with this name already exists/i, key: 'apiErrors.categoryDuplicateName' },
  { test: /category does not belong to this family/i, key: 'apiErrors.categoryNotInFamily' },
  { test: /category type does not match/i, key: 'apiErrors.categoryTypeMismatch' },
  { test: /still referenced by transactions or budgets/i, key: 'apiErrors.categoryInUsePermanentDelete' },
  { test: /original category no longer exists|replacement category/i, key: 'apiErrors.txReplacementCategoryRequired' },
  { test: /category not found/i, key: 'apiErrors.categoryNotFound' },
  { test: /cannot add contributions to an archived or cancelled goal/i, key: 'apiErrors.goalClosedForContributions' },
  { test: /duplicate contributor/i, key: 'apiErrors.duplicateContributor' },
  { test: /end date must be on or after start date|end time must be after start time/i, key: 'apiErrors.invalidDateRange' },
  { test: /exceeded the 30-day|retention period \(30 days\) has expired/i, key: 'apiErrors.trashRetentionExpired' },
  { test: /only owner, admin, or the (event |task )?creator can/i, key: 'apiErrors.creatorOrAdminRequired' },
  { test: /amount must be/i, key: 'apiErrors.invalidAmount' },

  // Tasks & Calendar
  { test: /invalid priority/i, key: 'apiErrors.invalidPriority' },
  { test: /invalid task status|invalid savings goal status|status must be/i, key: 'apiErrors.invalidStatus' },
  { test: /type must be income or expense/i, key: 'apiErrors.invalidTxType' },

  // Memories & Media
  { test: /only the memory creator|only the owner can upload to a private album/i, key: 'apiErrors.memoryCreatorOnly' },
  { test: /only family and private privacy modes/i, key: 'apiErrors.invalidPrivacyMode' },
  { test: /visibility is required/i, key: 'apiErrors.visibilityRequired' },
  { test: /familyid is required/i, key: 'apiErrors.familyIdRequired' },
  { test: /file must not be empty/i, key: 'apiErrors.fileEmpty' },
  { test: /file size exceeds|payload too large/i, key: 'apiErrors.fileTooLarge' },
  { test: /unsupported (receipt )?file type/i, key: 'apiErrors.unsupportedFileType' },
  { test: /signed url has expired|invalid media signature|invalid file path/i, key: 'apiErrors.mediaLinkExpired' },
  { test: /cloudinary|failed to upload media|failed to store media|media storage unavailable/i, key: 'apiErrors.mediaUploadFailed' },
  { test: /image\/video url must start with http/i, key: 'apiErrors.invalidMediaUrl' },

  // Genealogy & Voting
  { test: /only_new_unlinked_member/i, key: 'apiErrors.genealogyOnlyNewMember' },
  { test: /same_or_higher_generation_parent/i, key: 'apiErrors.genealogyInvalidGenerationParent' },
  { test: /different_generation_spouse/i, key: 'apiErrors.genealogyInvalidGenerationSpouse' },
  { test: /cycle|own ancestor|cannot be their own (parent|spouse)|cannot be.*parent of/i, key: 'apiErrors.genealogyCycle' },
  { test: /at most 2 biological parents/i, key: 'apiErrors.maxTwoParents' },
  { test: /parent must be born before the child/i, key: 'apiErrors.parentBornBeforeChild' },
  { test: /spouses cannot also be parent and child/i, key: 'apiErrors.spouseCannotBeParentChild' },
  { test: /spouse relationship already exists|parent-child relationship already exists/i, key: 'apiErrors.relationshipAlreadyExists' },
  { test: /birth date cannot be in the future|death date cannot be in the future/i, key: 'apiErrors.dateInFuture' },
  { test: /death date cannot be before birth date/i, key: 'apiErrors.deathBeforeBirth' },
  { test: /birth order must be between/i, key: 'apiErrors.invalidBirthOrder' },
  { test: /invalid parent-child relationship type/i, key: 'apiErrors.invalidParentType' },
  { test: /cannot.*same person|merge a person into themselves/i, key: 'apiErrors.samePersonError' },
  { test: /please transfer genealogy owner role/i, key: 'apiErrors.transferGenealogyOwnerFirst' },
  { test: /new owner must be an active admin or member/i, key: 'apiErrors.invalidNewGenealogyOwner' },
  { test: /this family is already linked to this genealogy/i, key: 'apiErrors.familyAlreadyLinked' },
  { test: /an active invitation already exists for this family/i, key: 'apiErrors.genealogyInviteExists' },
  { test: /no eligible unlinked family found/i, key: 'apiErrors.noEligibleUnlinkedFamily' },
  { test: /branch deletion does not require a vote/i, key: 'apiErrors.branchDeleteNoVote' },
  { test: /an identical vote is already open/i, key: 'apiErrors.identicalVoteOpen' },
  { test: /no active linked families to vote/i, key: 'apiErrors.noFamiliesToVote' },
  { test: /vote deadline has passed/i, key: 'apiErrors.voteDeadlinePassed' },
  { test: /not an eligible active family representative in this vote/i, key: 'apiErrors.notEligibleVoter' },
  { test: /choice must be yes or no|invalid vote type|duration must be/i, key: 'apiErrors.invalidVoteInput' },
  { test: /already cast|already voted/i, key: 'apiErrors.alreadyVoted' },
  { test: /vote.*not open|vote.*closed/i, key: 'apiErrors.voteClosed' },
  { test: /proposed user is already the representative/i, key: 'apiErrors.alreadyRepresentative' },
  { test: /only the current or proposed representative|not a party to this representative change/i, key: 'apiErrors.repChangePartyOnly' },
  { test: /trash item is no longer active/i, key: 'apiErrors.trashItemInactive' },
  { test: /only (the )?(current )?genealogy owner can/i, key: 'apiErrors.genealogyOwnerRequired' },
  { test: /only (genealogy )?owner or (representative )?admin|only (the designated )?family representative|cannot delete/i, key: 'apiErrors.genealogyAdminRequired' },
  { test: /only the current genealogy owner/i, key: 'apiErrors.genealogyOwnerRequired' },
  { test: /viewers.*read-only|viewers cannot/i, key: 'apiErrors.viewerReadOnly' },
  { test: /do not have (access|permission)|forbidden/i, key: 'apiErrors.forbidden' },
  { test: /not found|unavailable/i, key: 'apiErrors.notFound' },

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
