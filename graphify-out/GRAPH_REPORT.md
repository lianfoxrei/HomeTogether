# HomeTogether — Knowledge Graph Report (Graphify)

> Generated: 2026-12-25T19:39:18.534Z · **225 nodes** · **687 edges** · **18 communities** (161 Java + 64 TS/TSX files).
> **AI Token-Saving Rule:** Read this report FIRST to locate exact files, API endpoints, services, and UI pages before running raw file searches.

## 1. God Nodes (Highest Connectivity Hubs)

| Node | Kind | Community | Connections | File |
|---|---|---|---:|---|
| `GenealogyService` | Service | Backend: Genealogy & Governance | 37 | `backend/src/main/java/com/hometogether/genealogy/service/GenealogyService.java` |
| `CurrentUser` | record | Backend: Auth & Security | 34 | `backend/src/main/java/com/hometogether/auth/security/CurrentUser.java` |
| `GenealogyPortalService` | Service | Backend: Genealogy & Governance | 28 | `backend/src/main/java/com/hometogether/genealogy/service/GenealogyPortalService.java` |
| `GenealogyGovernanceExtraService` | Service | Backend: Genealogy & Governance | 26 | `backend/src/main/java/com/hometogether/genealogy/service/GenealogyGovernanceExtraService.java` |
| `NotificationDigestScheduler` | class | Backend: Notifications & Audit | 24 | `backend/src/main/java/com/hometogether/notification/service/NotificationDigestScheduler.java` |
| `ToastProvider` | Component | Frontend: UI Components | 24 | `frontend/src/components/ToastProvider.tsx` |
| `FamilyService` | Service | Backend: Family Management | 23 | `backend/src/main/java/com/hometogether/family/service/FamilyService.java` |
| `FamilyFinanceService` | Service | Backend: Family Finance | 23 | `backend/src/main/java/com/hometogether/finance/service/FamilyFinanceService.java` |
| `GenealogyInviteLinkService` | Service | Backend: Genealogy & Governance | 23 | `backend/src/main/java/com/hometogether/genealogy/service/GenealogyInviteLinkService.java` |
| `authApi` | ApiService | Frontend: API Services | 23 | `frontend/src/services/authApi.ts` |
| `GenealogyAdvancedService` | Service | Backend: Genealogy & Governance | 22 | `backend/src/main/java/com/hometogether/genealogy/service/GenealogyAdvancedService.java` |
| `AppShellPage` | Page | Frontend: Public & Auth Pages | 22 | `frontend/src/pages/AppShellPage.tsx` |
| `AiAssistantService` | Service | Backend: ai | 21 | `backend/src/main/java/com/hometogether/ai/service/AiAssistantService.java` |
| `User` | Entity | Backend: Auth & Security | 21 | `backend/src/main/java/com/hometogether/auth/entity/User.java` |
| `UserRepository` | Repository | Backend: Auth & Security | 19 | `backend/src/main/java/com/hometogether/auth/repository/UserRepository.java` |

## 2. Communities & File Index

### Backend: admin (2 nodes)
- **AdminService** (Service, deg 18): `backend/src/main/java/com/hometogether/admin/service/AdminService.java`
- **AdminController** (Controller, deg 5): `backend/src/main/java/com/hometogether/admin/controller/AdminController.java` — `POST /api/admin/auth/login, GET /api/admin/overview, GET /api/admin/users, PATCH /api/admin/users/{userId}/status ...`

### Backend: ai (2 nodes)
- **AiAssistantService** (Service, deg 21): `backend/src/main/java/com/hometogether/ai/service/AiAssistantService.java`
- **AiAssistantController** (Controller, deg 2): `backend/src/main/java/com/hometogether/ai/controller/AiAssistantController.java` — `POST /api/ai/chat`

### Backend: Auth & Security (24 nodes)
- **CurrentUser** (record, deg 34): `backend/src/main/java/com/hometogether/auth/security/CurrentUser.java`
- **User** (Entity, deg 21): `backend/src/main/java/com/hometogether/auth/entity/User.java`
- **UserRepository** (Repository, deg 19): `backend/src/main/java/com/hometogether/auth/repository/UserRepository.java`
- **AuthService** (Service, deg 18): `backend/src/main/java/com/hometogether/auth/service/AuthService.java`
- **AccountSecurityService** (Service, deg 13): `backend/src/main/java/com/hometogether/auth/service/AccountSecurityService.java`
- **UserSessionRepository** (Repository, deg 6): `backend/src/main/java/com/hometogether/auth/repository/UserSessionRepository.java`
- **JwtAuthenticationFilter** (class, deg 6): `backend/src/main/java/com/hometogether/auth/security/JwtAuthenticationFilter.java`
- **UserSession** (Entity, deg 5): `backend/src/main/java/com/hometogether/auth/entity/UserSession.java`
- **JwtTokenService** (Service, deg 5): `backend/src/main/java/com/hometogether/auth/service/JwtTokenService.java`
- **AuthIdentity** (Entity, deg 4): `backend/src/main/java/com/hometogether/auth/entity/AuthIdentity.java`
- **AuthIdentityRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/auth/repository/AuthIdentityRepository.java`
- **LoginHistory** (Entity, deg 3): `backend/src/main/java/com/hometogether/auth/entity/LoginHistory.java`
- **LoginHistoryRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/auth/repository/LoginHistoryRepository.java`
- **AccountSecurityController** (Controller, deg 2): `backend/src/main/java/com/hometogether/auth/controller/AccountSecurityController.java` — `POST /api/auth/logout, POST /api/auth/logout-all, POST /api/auth/change-password, POST /api/auth/google/link ...`
- **AuthController** (Controller, deg 2): `backend/src/main/java/com/hometogether/auth/controller/AuthController.java` — `GET /api/auth/config, POST /api/auth/register, POST /api/auth/verify-email, POST /api/auth/resend-verification ...`
- **EmailVerificationToken** (Entity, deg 2): `backend/src/main/java/com/hometogether/auth/entity/EmailVerificationToken.java`
- **PasswordResetToken** (Entity, deg 2): `backend/src/main/java/com/hometogether/auth/entity/PasswordResetToken.java`
- **EmailVerificationTokenRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/auth/repository/EmailVerificationTokenRepository.java`
- **PasswordResetTokenRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/auth/repository/PasswordResetTokenRepository.java`
- **AuthDtos** (class, deg 0): `backend/src/main/java/com/hometogether/auth/dto/AuthDtos.java`
- **SecurityDtos** (class, deg 0): `backend/src/main/java/com/hometogether/auth/dto/SecurityDtos.java`
- **EmailOtpService** (Service, deg 0): `backend/src/main/java/com/hometogether/auth/service/EmailOtpService.java`
- **GoogleIdTokenVerifierService** (Service, deg 0): `backend/src/main/java/com/hometogether/auth/service/GoogleIdTokenVerifierService.java`
- **IpGeolocationService** (Service, deg 0): `backend/src/main/java/com/hometogether/auth/service/IpGeolocationService.java`

### Backend: Calendar & Tasks (12 nodes)
- **FamilyCalendarService** (Service, deg 12): `backend/src/main/java/com/hometogether/calendar/service/FamilyCalendarService.java`
- **FamilyTaskService** (Service, deg 10): `backend/src/main/java/com/hometogether/task/service/FamilyTaskService.java`
- **FamilyCalendarController** (Controller, deg 4): `backend/src/main/java/com/hometogether/calendar/controller/FamilyCalendarController.java` — `GET /api/families/{familyId}/events, POST /api/families/{familyId}/events, PATCH /api/families/{familyId}/events/{eventId}, DELETE /api/families/{familyId}/events/{eventId} ...`
- **FamilyEvent** (Entity, deg 4): `backend/src/main/java/com/hometogether/calendar/entity/FamilyEvent.java`
- **FamilyEventRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/calendar/repository/FamilyEventRepository.java`
- **FamilyTask** (Entity, deg 4): `backend/src/main/java/com/hometogether/task/entity/FamilyTask.java`
- **FamilyTaskRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/task/repository/FamilyTaskRepository.java`
- **FamilyTaskController** (Controller, deg 3): `backend/src/main/java/com/hometogether/task/controller/FamilyTaskController.java` — `GET /api/families/{familyId}/tasks, GET /api/families/{familyId}/tasks/trash, POST /api/families/{familyId}/tasks/{taskId}/restore, DELETE /api/families/{familyId}/tasks/{taskId}/permanent ...`
- **EventParticipant** (Entity, deg 2): `backend/src/main/java/com/hometogether/calendar/entity/EventParticipant.java`
- **EventParticipantRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/calendar/repository/EventParticipantRepository.java`
- **CalendarDtos** (class, deg 0): `backend/src/main/java/com/hometogether/calendar/dto/CalendarDtos.java`
- **TaskDtos** (class, deg 0): `backend/src/main/java/com/hometogether/task/dto/TaskDtos.java`

### Backend: core (1 nodes)
- **HomeTogetherApplication** (class, deg 0): `backend/src/main/java/com/hometogether/HomeTogetherApplication.java`

### Backend: Core & Seed (3 nodes)
- **SecurityConfig** (class, deg 1): `backend/src/main/java/com/hometogether/common/config/SecurityConfig.java`
- **ApiExceptionHandler** (Controller, deg 0): `backend/src/main/java/com/hometogether/common/web/ApiExceptionHandler.java`
- **HealthController** (Controller, deg 0): `backend/src/main/java/com/hometogether/common/web/HealthController.java` — `GET /api/health`

### Backend: Family Finance (16 nodes)
- **FamilyFinanceService** (Service, deg 23): `backend/src/main/java/com/hometogether/finance/service/FamilyFinanceService.java`
- **FinanceTransactionRepository** (Repository, deg 5): `backend/src/main/java/com/hometogether/finance/repository/FinanceTransactionRepository.java`
- **FamilyBudget** (Entity, deg 4): `backend/src/main/java/com/hometogether/finance/entity/FamilyBudget.java`
- **FinanceTransaction** (Entity, deg 4): `backend/src/main/java/com/hometogether/finance/entity/FinanceTransaction.java`
- **SavingsGoal** (Entity, deg 4): `backend/src/main/java/com/hometogether/finance/entity/SavingsGoal.java`
- **FamilyBudgetRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/finance/repository/FamilyBudgetRepository.java`
- **SavingsGoalRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/finance/repository/SavingsGoalRepository.java`
- **FamilyFinanceController** (Controller, deg 3): `backend/src/main/java/com/hometogether/finance/controller/FamilyFinanceController.java` — `GET /api/families/{familyId}/finance/categories, POST /api/families/{familyId}/finance/categories, PATCH /api/families/{familyId}/finance/categories/{categoryId}, DELETE /api/families/{familyId}/finance/categories/{categoryId} ...`
- **FinanceCategory** (Entity, deg 3): `backend/src/main/java/com/hometogether/finance/entity/FinanceCategory.java`
- **FinanceCategoryRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/finance/repository/FinanceCategoryRepository.java`
- **SavingsGoalContribution** (Entity, deg 2): `backend/src/main/java/com/hometogether/finance/entity/SavingsGoalContribution.java`
- **TransactionContributor** (Entity, deg 2): `backend/src/main/java/com/hometogether/finance/entity/TransactionContributor.java`
- **SavingsGoalContributionRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/finance/repository/SavingsGoalContributionRepository.java`
- **TransactionContributorRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/finance/repository/TransactionContributorRepository.java`
- **FinanceCategorySeeder** (class, deg 2): `backend/src/main/java/com/hometogether/finance/service/FinanceCategorySeeder.java`
- **FinanceDtos** (class, deg 0): `backend/src/main/java/com/hometogether/finance/dto/FinanceDtos.java`

### Backend: Family Management (15 nodes)
- **FamilyService** (Service, deg 23): `backend/src/main/java/com/hometogether/family/service/FamilyService.java`
- **FamilyMemberRepository** (Repository, deg 14): `backend/src/main/java/com/hometogether/family/repository/FamilyMemberRepository.java`
- **FamilyRepository** (Repository, deg 12): `backend/src/main/java/com/hometogether/family/repository/FamilyRepository.java`
- **FamilyMember** (Entity, deg 10): `backend/src/main/java/com/hometogether/family/entity/FamilyMember.java`
- **Family** (Entity, deg 9): `backend/src/main/java/com/hometogether/family/entity/Family.java`
- **FamilyController** (Controller, deg 6): `backend/src/main/java/com/hometogether/family/controller/FamilyController.java` — `POST /api/families, GET /api/families, GET /api/families/{familyId}, PATCH /api/families/{familyId} ...`
- **FamilyInvitation** (Entity, deg 2): `backend/src/main/java/com/hometogether/family/entity/FamilyInvitation.java`
- **FamilyInviteLink** (Entity, deg 2): `backend/src/main/java/com/hometogether/family/entity/FamilyInviteLink.java`
- **FamilyJoinRequest** (Entity, deg 2): `backend/src/main/java/com/hometogether/family/entity/FamilyJoinRequest.java`
- **FamilyRoleHistory** (Entity, deg 2): `backend/src/main/java/com/hometogether/family/entity/FamilyRoleHistory.java`
- **FamilyInvitationRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/family/repository/FamilyInvitationRepository.java`
- **FamilyInviteLinkRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/family/repository/FamilyInviteLinkRepository.java`
- **FamilyJoinRequestRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/family/repository/FamilyJoinRequestRepository.java`
- **FamilyRoleHistoryRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/family/repository/FamilyRoleHistoryRepository.java`
- **FamilyDtos** (class, deg 0): `backend/src/main/java/com/hometogether/family/dto/FamilyDtos.java`

### Backend: Genealogy & Governance (52 nodes)
- **GenealogyService** (Service, deg 37): `backend/src/main/java/com/hometogether/genealogy/service/GenealogyService.java`
- **GenealogyPortalService** (Service, deg 28): `backend/src/main/java/com/hometogether/genealogy/service/GenealogyPortalService.java`
- **GenealogyGovernanceExtraService** (Service, deg 26): `backend/src/main/java/com/hometogether/genealogy/service/GenealogyGovernanceExtraService.java`
- **GenealogyInviteLinkService** (Service, deg 23): `backend/src/main/java/com/hometogether/genealogy/service/GenealogyInviteLinkService.java`
- **GenealogyAdvancedService** (Service, deg 22): `backend/src/main/java/com/hometogether/genealogy/service/GenealogyAdvancedService.java`
- **GenealogyFamilyRepository** (Repository, deg 11): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyFamilyRepository.java`
- **GenealogyRepository** (Repository, deg 11): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyRepository.java`
- **Genealogy** (Entity, deg 10): `backend/src/main/java/com/hometogether/genealogy/entity/Genealogy.java`
- **GenealogyFamily** (Entity, deg 10): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyFamily.java`
- **GenealogySuccessionScheduler** (class, deg 8): `backend/src/main/java/com/hometogether/genealogy/service/GenealogySuccessionScheduler.java`
- **GenealogyPersonRepository** (Repository, deg 6): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyPersonRepository.java`
- **GenealogyPerson** (Entity, deg 5): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyPerson.java`
- **GenealogyTrashItem** (Entity, deg 5): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyTrashItem.java`
- **GenealogyTrashItemRepository** (Repository, deg 5): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyTrashItemRepository.java`
- **GenealogyLinkRequest** (Entity, deg 4): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyLinkRequest.java`
- **GenealogyEventRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyEventRepository.java`
- **GenealogyLinkRequestRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyLinkRequestRepository.java`
- **GenealogyNoteRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyNoteRepository.java`
- **GenealogyVoteRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyVoteRepository.java`
- **GenealogyController** (Controller, deg 3): `backend/src/main/java/com/hometogether/genealogy/controller/GenealogyController.java` — `POST /api/genealogies, GET /api/genealogies, GET /api/genealogies/{genealogyId}/tree, POST /api/genealogies/{genealogyId}/links/request ...`
- **GenealogyEvent** (Entity, deg 3): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyEvent.java`
- **GenealogyNote** (Entity, deg 3): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyNote.java`
- **GenealogyRelationship** (Entity, deg 3): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyRelationship.java`
- **GenealogyVote** (Entity, deg 3): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyVote.java`
- **GenealogyVoteElectorate** (Entity, deg 3): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyVoteElectorate.java`
- **GenealogyCategoryRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyCategoryRepository.java`
- **GenealogyLibraryAlbumRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyLibraryAlbumRepository.java`
- **GenealogyLibraryItemRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyLibraryItemRepository.java`
- **GenealogyPostRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyPostRepository.java`
- **GenealogyRelationshipRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyRelationshipRepository.java`
- **GenealogyVoteBallotRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyVoteBallotRepository.java`
- **GenealogyVoteElectorateRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyVoteElectorateRepository.java`
- **GenealogyAdvancedController** (Controller, deg 2): `backend/src/main/java/com/hometogether/genealogy/controller/GenealogyAdvancedController.java` — `GET /api/genealogies/{genealogyId}/persons/{personId}/notes, POST /api/genealogies/{genealogyId}/persons/{personId}/notes, POST /api/genealogies/{genealogyId}/persons/merge, POST /api/genealogies/{genealogyId}/representatives/change-request ...`
- **GenealogyGovernanceExtraController** (Controller, deg 2): `backend/src/main/java/com/hometogether/genealogy/controller/GenealogyGovernanceExtraController.java` — `PATCH /api/genealogies/{genealogyId}/persons/{personId}, DELETE /api/genealogies/{genealogyId}/persons/{personId}/notes/{noteId}, GET /api/genealogies/{genealogyId}/events, POST /api/genealogies/{genealogyId}/events ...`
- **GenealogyInviteLinkController** (Controller, deg 2): `backend/src/main/java/com/hometogether/genealogy/controller/GenealogyInviteLinkController.java` — `POST /api/genealogies/{genealogyId}/invite-links, GET /api/genealogies/{genealogyId}/invite-links, DELETE /api/genealogies/{genealogyId}/invite-links/{linkId}, GET /api/genealogy-invite-links/{code}/preview ...`
- **GenealogyPortalController** (Controller, deg 2): `backend/src/main/java/com/hometogether/genealogy/controller/GenealogyPortalController.java` — `GET /api/genealogies/{genealogyId}/categories, POST /api/genealogies/{genealogyId}/categories, PATCH /api/genealogies/{genealogyId}/categories/{categoryId}, DELETE /api/genealogies/{genealogyId}/categories/{categoryId} ...`
- **GenealogyCategory** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyCategory.java`
- **GenealogyInvitation** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyInvitation.java`
- **GenealogyInviteLink** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyInviteLink.java`
- **GenealogyLibraryAlbum** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyLibraryAlbum.java`
- **GenealogyLibraryItem** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyLibraryItem.java`
- **GenealogyOwnerHistory** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyOwnerHistory.java`
- **GenealogyPersonMergeHistory** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyPersonMergeHistory.java`
- **GenealogyPost** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyPost.java`
- **GenealogyRepresentativeChangeRequest** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyRepresentativeChangeRequest.java`
- **GenealogyVoteBallot** (Entity, deg 2): `backend/src/main/java/com/hometogether/genealogy/entity/GenealogyVoteBallot.java`
- **GenealogyInvitationRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyInvitationRepository.java`
- **GenealogyInviteLinkRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyInviteLinkRepository.java`
- **GenealogyOwnerHistoryRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyOwnerHistoryRepository.java`
- **GenealogyPersonMergeHistoryRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyPersonMergeHistoryRepository.java`
- **GenealogyRepresentativeChangeRequestRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/genealogy/repository/GenealogyRepresentativeChangeRequestRepository.java`
- **GenealogyDtos** (class, deg 0): `backend/src/main/java/com/hometogether/genealogy/dto/GenealogyDtos.java`

### Backend: Memories & Media (17 nodes)
- **MemoryService** (Service, deg 17): `backend/src/main/java/com/hometogether/memory/service/MemoryService.java`
- **MediaStorageService** (Service, deg 15): `backend/src/main/java/com/hometogether/memory/service/MediaStorageService.java`
- **MemoryRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/memory/repository/MemoryRepository.java`
- **MemoryController** (Controller, deg 3): `backend/src/main/java/com/hometogether/memory/controller/MemoryController.java` — `GET /api/memories, GET /api/memories/{memoryId}, POST /api/memories, PATCH /api/memories/{memoryId} ...`
- **MediaFile** (Entity, deg 3): `backend/src/main/java/com/hometogether/memory/entity/MediaFile.java`
- **MediaFileRepository** (Repository, deg 3): `backend/src/main/java/com/hometogether/memory/repository/MediaFileRepository.java`
- **MediaController** (Controller, deg 2): `backend/src/main/java/com/hometogether/memory/controller/MediaController.java` — `POST /api/memories/{memoryId}/media, GET /api/memories/{memoryId}/media, DELETE /api/memories/{memoryId}/media/{mediaId}, GET /api/media/download/{mediaId}`
- **AlbumMedia** (Entity, deg 2): `backend/src/main/java/com/hometogether/memory/entity/AlbumMedia.java`
- **Memory** (Entity, deg 2): `backend/src/main/java/com/hometogether/memory/entity/Memory.java`
- **MemoryAlbum** (Entity, deg 2): `backend/src/main/java/com/hometogether/memory/entity/MemoryAlbum.java`
- **MemoryMedia** (Entity, deg 2): `backend/src/main/java/com/hometogether/memory/entity/MemoryMedia.java`
- **AlbumMediaRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/memory/repository/AlbumMediaRepository.java`
- **MemoryAlbumRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/memory/repository/MemoryAlbumRepository.java`
- **MemoryCustomViewerRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/memory/repository/MemoryCustomViewerRepository.java`
- **MemoryMediaRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/memory/repository/MemoryMediaRepository.java`
- **MemoryCustomViewer** (Entity, deg 1): `backend/src/main/java/com/hometogether/memory/entity/MemoryCustomViewer.java`
- **MemoryDtos** (class, deg 0): `backend/src/main/java/com/hometogether/memory/dto/MemoryDtos.java`

### Backend: Notifications & Audit (11 nodes)
- **NotificationDigestScheduler** (class, deg 24): `backend/src/main/java/com/hometogether/notification/service/NotificationDigestScheduler.java`
- **AuditService** (Service, deg 17): `backend/src/main/java/com/hometogether/audit/service/AuditService.java`
- **NotificationService** (Service, deg 14): `backend/src/main/java/com/hometogether/notification/service/NotificationService.java`
- **AuditLogController** (Controller, deg 12): `backend/src/main/java/com/hometogether/audit/controller/AuditLogController.java` — `GET /api/families/{familyId}/audit-logs, GET /api/genealogies/{genealogyId}/audit-logs`
- **AuditLog** (Entity, deg 4): `backend/src/main/java/com/hometogether/audit/entity/AuditLog.java`
- **AuditLogRepository** (Repository, deg 4): `backend/src/main/java/com/hometogether/audit/repository/AuditLogRepository.java`
- **NotificationEmailService** (Service, deg 4): `backend/src/main/java/com/hometogether/notification/service/NotificationEmailService.java`
- **NotificationController** (Controller, deg 3): `backend/src/main/java/com/hometogether/notification/controller/NotificationController.java` — `GET /api/notifications, PATCH /api/notifications/{id}/read, POST /api/notifications/read-all`
- **Notification** (Entity, deg 2): `backend/src/main/java/com/hometogether/notification/entity/Notification.java`
- **NotificationRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/notification/repository/NotificationRepository.java`
- **NotificationDtos** (class, deg 0): `backend/src/main/java/com/hometogether/notification/dto/NotificationDtos.java`

### Backend: User Profile (6 nodes)
- **UserProfileService** (Service, deg 12): `backend/src/main/java/com/hometogether/user/service/UserProfileService.java`
- **GenealogyFamilyMemberRepository** (Repository, deg 7): `backend/src/main/java/com/hometogether/user/repository/GenealogyFamilyMemberRepository.java`
- **GenealogyFamilyMember** (Entity, deg 6): `backend/src/main/java/com/hometogether/user/entity/GenealogyFamilyMember.java`
- **UserProfileController** (Controller, deg 4): `backend/src/main/java/com/hometogether/user/controller/UserProfileController.java` — `GET /api/users/me, PATCH /api/users/me, POST /api/users/me/avatar, GET /api/users/lookup ...`
- **DashboardStatsRepository** (Repository, deg 2): `backend/src/main/java/com/hometogether/user/repository/DashboardStatsRepository.java`
- **UserDtos** (class, deg 0): `backend/src/main/java/com/hometogether/user/dto/UserDtos.java`

### Frontend: API Services (3 nodes)
- **authApi** (ApiService, deg 23): `frontend/src/services/authApi.ts`
- **heritageApi** (ApiService, deg 18): `frontend/src/services/heritageApi.ts`
- **familyLifeApi** (ApiService, deg 14): `frontend/src/services/familyLifeApi.ts`

### Frontend: App Pages (17 nodes)
- **GenealogyPage** (Page, deg 14): `frontend/src/pages/app/GenealogyPage.tsx`
- **FinancePage** (Page, deg 12): `frontend/src/pages/app/FinancePage.tsx`
- **MemoriesPage** (Page, deg 11): `frontend/src/pages/app/MemoriesPage.tsx`
- **TasksPage** (Page, deg 11): `frontend/src/pages/app/TasksPage.tsx`
- **CalendarPage** (Page, deg 10): `frontend/src/pages/app/CalendarPage.tsx`
- **FinanceBudgetsPage** (Page, deg 10): `frontend/src/pages/app/FinanceBudgetsPage.tsx`
- **FinanceGoalsPage** (Page, deg 10): `frontend/src/pages/app/FinanceGoalsPage.tsx`
- **FinanceCategoriesPage** (Page, deg 9): `frontend/src/pages/app/FinanceCategoriesPage.tsx`
- **SecurityPage** (Page, deg 9): `frontend/src/pages/app/SecurityPage.tsx`
- **FamilyDetailPage** (Page, deg 8): `frontend/src/pages/app/FamilyDetailPage.tsx`
- **FamilyOverviewPage** (Page, deg 8): `frontend/src/pages/app/FamilyOverviewPage.tsx`
- **AdminDashboardPage** (Page, deg 7): `frontend/src/pages/app/AdminDashboardPage.tsx`
- **GenealogyPortalSections** (Page, deg 7): `frontend/src/pages/app/genealogy/GenealogyPortalSections.tsx`
- **PersonDetailModal** (Page, deg 6): `frontend/src/pages/app/genealogy/PersonDetailModal.tsx`
- **FamiliesPage** (Page, deg 5): `frontend/src/pages/app/FamiliesPage.tsx`
- **ProfilePage** (Page, deg 5): `frontend/src/pages/app/ProfilePage.tsx`
- **FamilyTreeCanvas** (Page, deg 2): `frontend/src/pages/app/genealogy/FamilyTreeCanvas.tsx`

### Frontend: Context & State (3 nodes)
- **ActiveFamilyContext** (Context, deg 14): `frontend/src/context/ActiveFamilyContext.tsx`
- **AuthContext** (Context, deg 11): `frontend/src/context/AuthContext.tsx`
- **ThemeContext** (Context, deg 5): `frontend/src/context/ThemeContext.tsx`

### Frontend: Core (9 nodes)
- **App** (Module, deg 14): `frontend/src/App.tsx`
- **gsap** (Module, deg 12): `frontend/src/lib/gsap.ts`
- **index** (Module, deg 6): `frontend/src/i18n/index.ts`
- **localizeApiMessage** (Module, deg 6): `frontend/src/utils/localizeApiMessage.ts`
- **googleGsi** (Module, deg 2): `frontend/src/lib/googleGsi.ts`
- **genealogyAuditText** (Module, deg 2): `frontend/src/utils/genealogyAuditText.ts`
- **lunarCalendar** (Module, deg 2): `frontend/src/utils/lunarCalendar.ts`
- **main** (Module, deg 1): `frontend/src/main.tsx`
- **vite-env.d** (Module, deg 0): `frontend/src/vite-env.d.ts`

### Frontend: Public & Auth Pages (7 nodes)
- **AppShellPage** (Page, deg 22): `frontend/src/pages/AppShellPage.tsx`
- **AdminPortalPage** (Page, deg 10): `frontend/src/pages/AdminPortalPage.tsx`
- **AuthPage** (Page, deg 9): `frontend/src/pages/AuthPage.tsx`
- **AdminLoginPage** (Page, deg 7): `frontend/src/pages/AdminLoginPage.tsx`
- **LandingPage** (Page, deg 6): `frontend/src/pages/LandingPage.tsx`
- **NotFoundPage** (Page, deg 3): `frontend/src/pages/NotFoundPage.tsx`
- **LegalPage** (Page, deg 2): `frontend/src/pages/LegalPage.tsx`

### Frontend: UI Components (25 nodes)
- **ToastProvider** (Component, deg 24): `frontend/src/components/ToastProvider.tsx`
- **ActivityLogButton** (Component, deg 16): `frontend/src/components/ActivityLogButton.tsx`
- **ConfirmModal** (Component, deg 14): `frontend/src/components/ConfirmModal.tsx`
- **GlassSelect** (Component, deg 14): `frontend/src/components/GlassSelect.tsx`
- **PaginationBar** (Component, deg 12): `frontend/src/components/PaginationBar.tsx`
- **GlassDatePicker** (Component, deg 9): `frontend/src/components/GlassDatePicker.tsx`
- **GlassNavbar** (Component, deg 7): `frontend/src/components/GlassNavbar.tsx`
- **AnimatedNumber** (Component, deg 5): `frontend/src/components/AnimatedNumber.tsx`
- **BrandMark** (Component, deg 5): `frontend/src/components/BrandMark.tsx`
- **LanguageSwitcher** (Component, deg 5): `frontend/src/components/LanguageSwitcher.tsx`
- **ThemeSwitcher** (Component, deg 5): `frontend/src/components/ThemeSwitcher.tsx`
- **AppSidebar** (Component, deg 4): `frontend/src/components/AppSidebar.tsx`
- **LoadingScreen** (Component, deg 4): `frontend/src/components/LoadingScreen.tsx`
- **ProtectedRoute** (Component, deg 4): `frontend/src/components/ProtectedRoute.tsx`
- **AiAssistantWidget** (Component, deg 3): `frontend/src/components/AiAssistantWidget.tsx`
- **CurrencyInput** (Component, deg 3): `frontend/src/components/CurrencyInput.tsx`
- **FeatureCardsSection** (Component, deg 3): `frontend/src/components/FeatureCardsSection.tsx`
- **House3DStage** (Component, deg 3): `frontend/src/components/House3DStage.tsx`
- **WorkspacePreview** (Component, deg 3): `frontend/src/components/WorkspacePreview.tsx`
- **CategoryIcon** (Component, deg 2): `frontend/src/components/CategoryIcon.tsx`
- **Hero3DStage** (Component, deg 2): `frontend/src/components/Hero3DStage.tsx`
- **Interactive3DHouseSection** (Component, deg 1): `frontend/src/components/Interactive3DHouseSection.tsx`
- **MemoriesJourneySection** (Component, deg 1): `frontend/src/components/MemoriesJourneySection.tsx`
- **ModernGlassHouse3D** (Component, deg 1): `frontend/src/components/ModernGlassHouse3D.tsx`
- **FaqSection** (Component, deg 0): `frontend/src/components/FaqSection.tsx`

## 3. REST API Endpoint Map

| Method | Endpoint | Controller |
|---|---|---|
| `POST` | `/api/admin/auth/login` | `AdminController` |
| `GET` | `/api/admin/overview` | `AdminController` |
| `GET` | `/api/admin/users` | `AdminController` |
| `PATCH` | `/api/admin/users/{userId}/status` | `AdminController` |
| `PATCH` | `/api/admin/users/{userId}/admin-role` | `AdminController` |
| `GET` | `/api/admin/families` | `AdminController` |
| `GET` | `/api/admin/genealogies` | `AdminController` |
| `GET` | `/api/admin/audit-logs` | `AdminController` |
| `POST` | `/api/ai/chat` | `AiAssistantController` |
| `GET` | `/api/families/{familyId}/audit-logs` | `AuditLogController` |
| `GET` | `/api/genealogies/{genealogyId}/audit-logs` | `AuditLogController` |
| `POST` | `/api/auth/logout` | `AccountSecurityController` |
| `POST` | `/api/auth/logout-all` | `AccountSecurityController` |
| `POST` | `/api/auth/change-password` | `AccountSecurityController` |
| `POST` | `/api/auth/google/link` | `AccountSecurityController` |
| `DELETE` | `/api/auth/google/unlink` | `AccountSecurityController` |
| `GET` | `/api/users/me/sessions` | `AccountSecurityController` |
| `DELETE` | `/api/users/me/sessions/{sessionId}` | `AccountSecurityController` |
| `GET` | `/api/users/me/login-history` | `AccountSecurityController` |
| `GET` | `/api/auth/config` | `AuthController` |
| `POST` | `/api/auth/register` | `AuthController` |
| `POST` | `/api/auth/verify-email` | `AuthController` |
| `POST` | `/api/auth/resend-verification` | `AuthController` |
| `POST` | `/api/auth/login` | `AuthController` |
| `POST` | `/api/auth/google` | `AuthController` |
| `POST` | `/api/auth/refresh` | `AuthController` |
| `POST` | `/api/auth/forgot-password` | `AuthController` |
| `POST` | `/api/auth/verify-reset-otp` | `AuthController` |
| `POST` | `/api/auth/reset-password` | `AuthController` |
| `GET` | `/api/families/{familyId}/events` | `FamilyCalendarController` |
| `POST` | `/api/families/{familyId}/events` | `FamilyCalendarController` |
| `PATCH` | `/api/families/{familyId}/events/{eventId}` | `FamilyCalendarController` |
| `DELETE` | `/api/families/{familyId}/events/{eventId}` | `FamilyCalendarController` |
| `GET` | `/api/families/{familyId}/events/trash` | `FamilyCalendarController` |
| `POST` | `/api/families/{familyId}/events/{eventId}/restore` | `FamilyCalendarController` |
| `DELETE` | `/api/families/{familyId}/events/{eventId}/permanent` | `FamilyCalendarController` |
| `GET` | `/api/health` | `HealthController` |
| `POST` | `/api/families` | `FamilyController` |
| `GET` | `/api/families` | `FamilyController` |
| `GET` | `/api/families/{familyId}` | `FamilyController` |
| `PATCH` | `/api/families/{familyId}` | `FamilyController` |
| `POST` | `/api/families/{familyId}/avatar` | `FamilyController` |
| `POST` | `/api/families/{familyId}/invitations` | `FamilyController` |
| `GET` | `/api/families/{familyId}/invitations` | `FamilyController` |
| `DELETE` | `/api/families/{familyId}/invitations/{invitationId}` | `FamilyController` |
| `GET` | `/api/family-invitations/pending` | `FamilyController` |
| `POST` | `/api/family-invitations/{token}/accept` | `FamilyController` |
| `POST` | `/api/family-invitations/{token}/reject` | `FamilyController` |
| `POST` | `/api/family-invitations/{invitationId}/accept-by-id` | `FamilyController` |
| `POST` | `/api/family-invitations/{invitationId}/reject-by-id` | `FamilyController` |
| `POST` | `/api/families/{familyId}/invite-links` | `FamilyController` |
| `GET` | `/api/families/{familyId}/invite-links` | `FamilyController` |
| `DELETE` | `/api/families/{familyId}/invite-links/{linkId}` | `FamilyController` |
| `POST` | `/api/family-invite-links/{token}/request-join` | `FamilyController` |
| `GET` | `/api/families/{familyId}/join-requests` | `FamilyController` |
| `POST` | `/api/families/{familyId}/join-requests/{requestId}/approve` | `FamilyController` |
| `POST` | `/api/families/{familyId}/join-requests/{requestId}/reject` | `FamilyController` |
| `PATCH` | `/api/families/{familyId}/members/{userId}/role` | `FamilyController` |
| `PATCH` | `/api/families/{familyId}/members/{userId}/family-title` | `FamilyController` |
| `POST` | `/api/families/{familyId}/transfer-admin` | `FamilyController` |
| `POST` | `/api/families/{familyId}/transfer-ownership` | `FamilyController` |
| `DELETE` | `/api/families/{familyId}/members/{userId}` | `FamilyController` |
| `POST` | `/api/families/{familyId}/leave` | `FamilyController` |
| `POST` | `/api/families/{familyId}/disband` | `FamilyController` |
| `GET` | `/api/families/{familyId}/finance/categories` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/categories` | `FamilyFinanceController` |
| `PATCH` | `/api/families/{familyId}/finance/categories/{categoryId}` | `FamilyFinanceController` |
| `DELETE` | `/api/families/{familyId}/finance/categories/{categoryId}` | `FamilyFinanceController` |
| `GET` | `/api/families/{familyId}/finance/categories/deleted` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/categories/{categoryId}/restore` | `FamilyFinanceController` |
| `DELETE` | `/api/families/{familyId}/finance/categories/{categoryId}/permanent` | `FamilyFinanceController` |
| `GET` | `/api/families/{familyId}/finance/transactions` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/transactions/{txId}/receipt` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/transactions` | `FamilyFinanceController` |
| `PATCH` | `/api/families/{familyId}/finance/transactions/{txId}` | `FamilyFinanceController` |
| `DELETE` | `/api/families/{familyId}/finance/transactions/{txId}` | `FamilyFinanceController` |
| `GET` | `/api/families/{familyId}/finance/transactions/trash` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/transactions/{txId}/restore` | `FamilyFinanceController` |
| `DELETE` | `/api/families/{familyId}/finance/transactions/{txId}/permanent` | `FamilyFinanceController` |
| `GET` | `/api/families/{familyId}/finance/summary` | `FamilyFinanceController` |
| `GET` | `/api/families/{familyId}/finance/budgets` | `FamilyFinanceController` |
| `GET` | `/api/families/{familyId}/finance/budgets/trash` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/budgets/{budgetId}/restore` | `FamilyFinanceController` |
| `DELETE` | `/api/families/{familyId}/finance/budgets/{budgetId}/permanent` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/budgets` | `FamilyFinanceController` |
| `PATCH` | `/api/families/{familyId}/finance/budgets/{budgetId}` | `FamilyFinanceController` |
| `DELETE` | `/api/families/{familyId}/finance/budgets/{budgetId}` | `FamilyFinanceController` |
| `GET` | `/api/families/{familyId}/finance/savings-goals` | `FamilyFinanceController` |
| `GET` | `/api/families/{familyId}/finance/savings-goals/trash` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/savings-goals` | `FamilyFinanceController` |
| `PATCH` | `/api/families/{familyId}/finance/savings-goals/{goalId}` | `FamilyFinanceController` |
| `DELETE` | `/api/families/{familyId}/finance/savings-goals/{goalId}` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/savings-goals/{goalId}/restore` | `FamilyFinanceController` |
| `DELETE` | `/api/families/{familyId}/finance/savings-goals/{goalId}/permanent` | `FamilyFinanceController` |
| `GET` | `/api/families/{familyId}/finance/savings-goals/{goalId}/contributions` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/savings-goals/{goalId}/contributions` | `FamilyFinanceController` |
| `PATCH` | `/api/families/{familyId}/finance/savings-goals/{goalId}/contributions/{contribId}` | `FamilyFinanceController` |
| `DELETE` | `/api/families/{familyId}/finance/savings-goals/{goalId}/contributions/{contribId}` | `FamilyFinanceController` |
| `POST` | `/api/families/{familyId}/finance/savings-goals/{goalId}/contributions/{contribId}/restore` | `FamilyFinanceController` |
| `GET` | `/api/genealogies/{genealogyId}/persons/{personId}/notes` | `GenealogyAdvancedController` |
| `POST` | `/api/genealogies/{genealogyId}/persons/{personId}/notes` | `GenealogyAdvancedController` |
| `POST` | `/api/genealogies/{genealogyId}/persons/merge` | `GenealogyAdvancedController` |
| `POST` | `/api/genealogies/{genealogyId}/representatives/change-request` | `GenealogyAdvancedController` |
| `POST` | `/api/genealogies/{genealogyId}/representatives/change-requests/{requestId}/consent` | `GenealogyAdvancedController` |
| `POST` | `/api/genealogies` | `GenealogyController` |
| `GET` | `/api/genealogies` | `GenealogyController` |
| `GET` | `/api/genealogies/{genealogyId}/tree` | `GenealogyController` |
| `POST` | `/api/genealogies/{genealogyId}/links/request` | `GenealogyController` |
| `POST` | `/api/genealogies/{genealogyId}/links/{requestId}/approve` | `GenealogyController` |
| `DELETE` | `/api/genealogies/{genealogyId}/links/families/{familyId}` | `GenealogyController` |
| `POST` | `/api/genealogies/{genealogyId}/persons` | `GenealogyController` |
| `DELETE` | `/api/genealogies/{genealogyId}/persons/{personId}` | `GenealogyController` |
| `DELETE` | `/api/genealogies/{genealogyId}/persons/{personId}/descendants` | `GenealogyController` |
| `POST` | `/api/genealogies/{genealogyId}/relations/parent-child` | `GenealogyController` |
| `POST` | `/api/genealogies/{genealogyId}/relations/spouse` | `GenealogyController` |
| `GET` | `/api/genealogies/{genealogyId}/trash` | `GenealogyController` |
| `POST` | `/api/genealogies/{genealogyId}/trash/{trashId}/restore` | `GenealogyController` |
| `DELETE` | `/api/genealogies/{genealogyId}/trash/{trashId}/permanent` | `GenealogyController` |
| `GET` | `/api/genealogies/{genealogyId}/votes` | `GenealogyController` |
| `POST` | `/api/genealogies/{genealogyId}/votes` | `GenealogyController` |
| `POST` | `/api/genealogies/{genealogyId}/votes/{voteId}/ballots` | `GenealogyController` |
| `PATCH` | `/api/genealogies/{genealogyId}/persons/{personId}` | `GenealogyGovernanceExtraController` |
| `DELETE` | `/api/genealogies/{genealogyId}/persons/{personId}/notes/{noteId}` | `GenealogyGovernanceExtraController` |
| `GET` | `/api/genealogies/{genealogyId}/events` | `GenealogyGovernanceExtraController` |
| `POST` | `/api/genealogies/{genealogyId}/events` | `GenealogyGovernanceExtraController` |
| `GET` | `/api/genealogies/{genealogyId}/links/requests` | `GenealogyGovernanceExtraController` |
| `POST` | `/api/genealogies/{genealogyId}/links/{requestId}/reject` | `GenealogyGovernanceExtraController` |
| `POST` | `/api/genealogies/{genealogyId}/transfer-owner` | `GenealogyGovernanceExtraController` |
| `POST` | `/api/genealogies/{genealogyId}/invite-links` | `GenealogyInviteLinkController` |
| `GET` | `/api/genealogies/{genealogyId}/invite-links` | `GenealogyInviteLinkController` |
| `DELETE` | `/api/genealogies/{genealogyId}/invite-links/{linkId}` | `GenealogyInviteLinkController` |
| `GET` | `/api/genealogy-invite-links/{code}/preview` | `GenealogyInviteLinkController` |
| `POST` | `/api/genealogy-invite-links/{code}/request-link` | `GenealogyInviteLinkController` |
| `POST` | `/api/genealogies/{genealogyId}/invitations` | `GenealogyInviteLinkController` |
| `GET` | `/api/genealogies/invitations/mine` | `GenealogyInviteLinkController` |
| `POST` | `/api/genealogies/invitations/{invitationId}/accept` | `GenealogyInviteLinkController` |
| `POST` | `/api/genealogies/invitations/{invitationId}/reject` | `GenealogyInviteLinkController` |
| `GET` | `/api/genealogies/{genealogyId}/categories` | `GenealogyPortalController` |
| `POST` | `/api/genealogies/{genealogyId}/categories` | `GenealogyPortalController` |
| `PATCH` | `/api/genealogies/{genealogyId}/categories/{categoryId}` | `GenealogyPortalController` |
| `DELETE` | `/api/genealogies/{genealogyId}/categories/{categoryId}` | `GenealogyPortalController` |
| `GET` | `/api/genealogies/{genealogyId}/posts` | `GenealogyPortalController` |
| `POST` | `/api/genealogies/{genealogyId}/posts` | `GenealogyPortalController` |
| `PATCH` | `/api/genealogies/{genealogyId}/posts/{postId}` | `GenealogyPortalController` |
| `POST` | `/api/genealogies/{genealogyId}/posts/{postId}/cover` | `GenealogyPortalController` |
| `DELETE` | `/api/genealogies/{genealogyId}/posts/{postId}` | `GenealogyPortalController` |
| `PATCH` | `/api/genealogies/{genealogyId}/events/{eventId}` | `GenealogyPortalController` |
| `DELETE` | `/api/genealogies/{genealogyId}/events/{eventId}` | `GenealogyPortalController` |
| `GET` | `/api/genealogies/{genealogyId}/library/albums` | `GenealogyPortalController` |
| `POST` | `/api/genealogies/{genealogyId}/library/albums` | `GenealogyPortalController` |
| `PATCH` | `/api/genealogies/{genealogyId}/library/albums/{albumId}` | `GenealogyPortalController` |
| `POST` | `/api/genealogies/{genealogyId}/library/albums/{albumId}/cover` | `GenealogyPortalController` |
| `DELETE` | `/api/genealogies/{genealogyId}/library/albums/{albumId}` | `GenealogyPortalController` |
| `GET` | `/api/genealogies/{genealogyId}/library` | `GenealogyPortalController` |
| `POST` | `/api/genealogies/{genealogyId}/library` | `GenealogyPortalController` |
| `POST` | `/api/genealogies/{genealogyId}/library/url` | `GenealogyPortalController` |
| `PATCH` | `/api/genealogies/{genealogyId}/persons/{personId}/avatar-url` | `GenealogyPortalController` |
| `PATCH` | `/api/genealogies/{genealogyId}/library/{itemId}` | `GenealogyPortalController` |
| `DELETE` | `/api/genealogies/{genealogyId}/library/{itemId}` | `GenealogyPortalController` |
| `GET` | `/api/genealogies/{genealogyId}/members` | `GenealogyPortalController` |
| `POST` | `/api/genealogies/{genealogyId}/persons/{personId}/avatar` | `GenealogyPortalController` |
| `POST` | `/api/memories/{memoryId}/media` | `MediaController` |
| `GET` | `/api/memories/{memoryId}/media` | `MediaController` |
| `DELETE` | `/api/memories/{memoryId}/media/{mediaId}` | `MediaController` |
| `GET` | `/api/media/download/{mediaId}` | `MediaController` |
| `GET` | `/api/memories` | `MemoryController` |
| `GET` | `/api/memories/{memoryId}` | `MemoryController` |
| `POST` | `/api/memories` | `MemoryController` |
| `PATCH` | `/api/memories/{memoryId}` | `MemoryController` |
| `DELETE` | `/api/memories/{memoryId}` | `MemoryController` |
| `GET` | `/api/albums` | `MemoryController` |
| `GET` | `/api/albums/{albumId}` | `MemoryController` |
| `POST` | `/api/albums` | `MemoryController` |
| `PATCH` | `/api/albums/{albumId}` | `MemoryController` |
| `POST` | `/api/albums/{albumId}/cover` | `MemoryController` |
| `DELETE` | `/api/albums/{albumId}` | `MemoryController` |
| `GET` | `/api/albums/{albumId}/media` | `MemoryController` |
| `GET` | `/api/families/{familyId}/memories/media` | `MemoryController` |
| `POST` | `/api/albums/{albumId}/media` | `MemoryController` |
| `PATCH` | `/api/albums/{albumId}/media/{albumMediaId}` | `MemoryController` |
| `DELETE` | `/api/albums/{albumId}/media/{albumMediaId}` | `MemoryController` |
| `GET` | `/api/notifications` | `NotificationController` |
| `PATCH` | `/api/notifications/{id}/read` | `NotificationController` |
| `POST` | `/api/notifications/read-all` | `NotificationController` |
| `GET` | `/api/families/{familyId}/tasks` | `FamilyTaskController` |
| `GET` | `/api/families/{familyId}/tasks/trash` | `FamilyTaskController` |
| `POST` | `/api/families/{familyId}/tasks/{taskId}/restore` | `FamilyTaskController` |
| `DELETE` | `/api/families/{familyId}/tasks/{taskId}/permanent` | `FamilyTaskController` |
| `POST` | `/api/families/{familyId}/tasks` | `FamilyTaskController` |
| `PATCH` | `/api/families/{familyId}/tasks/{taskId}` | `FamilyTaskController` |
| `DELETE` | `/api/families/{familyId}/tasks/{taskId}` | `FamilyTaskController` |
| `GET` | `/api/users/me` | `UserProfileController` |
| `PATCH` | `/api/users/me` | `UserProfileController` |
| `POST` | `/api/users/me/avatar` | `UserProfileController` |
| `GET` | `/api/users/lookup` | `UserProfileController` |
| `GET` | `/api/dashboard/summary` | `UserProfileController` |
