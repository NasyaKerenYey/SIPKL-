# SIPKL Account Activation — Implementation Plan

**Branch:** `feature/backend_new` (verified active; worktree clean)  
**Scope:** account invitations and activation only; no attendance, journals, assessment, or unrelated backend work.  
**Implementation is not authorized yet.**

## Existing code and relevant constraints

- `User` already has activation token, expiry, used-at fields, hidden token, date casts, and `isActivated()`; current activation route is `POST /api/auth/password/activate`.
- `AuthController::activate()` currently sets password and consumes token, but does not create/complete role profiles or atomically coordinate profile and account activation.
- `AuthController::login()` rejects `is_active=false`; new invited accounts must remain inactive until full activation.
- `UserController::store()` currently requires password and full profile data, immediately creates role profile, defaults new accounts active, generates a plaintext token but sends no email. `StoreUserRequest` requires full role-specific profile fields.
- Existing profile constraints: `siswas` requires `sekolah_id` and `nis`; `gurus.user_id` is required/unique and Guru has a required `sekolah_id`; `mentors` requires `perusahaan_id`. `nisn`, `kelas`, and mentor `nomor_surat_balasan` are nullable in the latest profile migration; honor actual final schema and business requirements.
- Mailgun transport dependency exists (`symfony/mailgun-mailer`); `config/services.php` has Mailgun domain/secret/endpoint; `config/mail.php` defaults to `MAIL_MAILER=mailgun`. `.env.example` instead says `MAIL_MAILER=smtp`, generic SMTP host, and has no Mailgun variables or frontend URL. Do not inspect or edit `.env` credentials. Resolve documented env example/default mismatch without changing away from Mailgun.

## Decisions and flow

1. **Student:** Admin creates pending User with name, email, role, and required `sekolah_id`. Student sets password and completes required profile fields from existing schema during activation. Store school context privately with a small additive migration; student cannot change it in activation payload.
2. **Teacher:** Admin searches existing Guru by NUPTK, then sends invitation for its already-linked User. Finding NUPTK must never activate account. Require linked User to still be pending; reject missing Guru, missing relation, already-active/activated account, or mismatched confirmed destination email. Do not create a replacement User or alter `Guru.user_id`. Teacher sets password and fills only allowed missing profile fields; keep NUPTK and school association sourced from existing Guru record.
3. **Mentor:** Admin creates pending User with name, email, and optional phone. Mentor sets password and supplies required company association plus remaining profile fields during activation.
4. Public token check reveals only the minimal name/email/role and required immutable form context; no activation token, credentials, sensitive identifiers, or role changes. Public activation completes all profile writes, activates User, and consumes token atomically.
5. Existing activation endpoint should be adapted rather than duplicated. Admin can resend invitation for a pending account without creating another user. Resend rotates token and expiry; account remains inactive.
6. Mail send is synchronous for the create/resend operation: on delivery exception, return generic failure and roll back account/token changes. Never log raw token or Mailgun credentials. Consider the external-mail/DB-commit edge case in implementation; tests should verify failure rollback.

## Files to create or change

**Create:**
- `database/migrations/<timestamp>_add_activation_metadata_to_users_table.php` — nullable JSON metadata for immutable activation context (student `sekolah_id`); add nothing else unless implementation proves necessary.
- `app/Mail/AccountActivationInvitation.php` and `resources/views/emails/activation-invitation.blade.php`.
- Role-aware invitation/activation request validation classes under `app/Http/Requests/` (reuse base request conventions; do not pass role as a writable field).
- `tests/Feature/AccountInvitationTest.php` and `tests/Feature/AccountActivationTest.php` (split only if coverage benefits).

**Change:**
- `app/Http/Requests/StoreUserRequest.php` — accept invitation inputs by role; remove password and full-profile requirements from invitation path while retaining required student school and existing teacher lookup needs.
- `app/Http/Controllers/Api/Admin/UserController.php` — transactional create/send invitation flow; teacher lookup via NUPTK uses existing linked pending User; add resend action; audit events without secrets.
- `app/Http/Controllers/Api/AuthController.php` — retain login/Sanctum; adapt existing activation action for role-specific validation and atomic profile+password+active+token-used updates; add token-check action.
- `app/Models/User.php` — fillable/cast metadata as needed; retain hidden activation token; clarify activation state semantics.
- `app/Http/Resources/UserResource.php` — expose safe activation state/expiry to admins, never token or metadata secrets.
- `routes/api.php` — retain current activation URI; add public throttled token-check URI and admin-only throttled resend URI inside existing admin auth/role middleware conventions.
- `config/sipkl.php` and `.env.example` — frontend activation URL/path and Mailgun variables/default alignment, no secrets.
- Existing `tests/Feature/AdminAccountSecurityTest.php` — update assertions for invitation creation and pending state.

No new dependency expected. No change to `gurus.user_id` migration: existing schema explicitly links Guru to existing User.

## Endpoint behavior

- `POST /api/admin/users`: create student/mentor invitation; teacher path identifies existing Guru by NUPTK and sends to existing pending User. Return safe user/status data only; no raw token.
- `POST /api/admin/users/{user}/resend-activation`: admin-only; pending accounts only; rotate token and send new email, no duplicate user.
- `GET /api/auth/activation/check?token=...`: public, throttled; return valid/expired/used/invalid state and minimal prefill/context. Generic response must avoid account enumeration beyond the invited token holder.
- `POST /api/auth/password/activate`: public, throttled; validate token/password and role-specific profile data; create/update profile and activate user in one DB transaction. Reject role/email/immutable relationship changes.
- `POST /api/v1/login`: existing behavior, pending and disabled users remain rejected; activated users retain existing Sanctum token flow.

## Database and token handling

- Existing token columns are present; no replacement migration needed for them.
- Add only nullable JSON `activation_metadata` to `users` for student school context; rollback drops only that column.
- Store token as SHA-256 hash in existing `activation_token` column; send raw random token only by email, and compare hashes on check/activation. Existing column length accommodates 64-character hash. New tokens have configured expiry, single-use behavior, and are rotated on resend.
- Activation transaction locks/rechecks pending User and token state to block simultaneous/replayed activation. Create/update role profile first within transaction; persist active state and token-used timestamp only in same transaction. Keep inactive users blocked by existing login check.

## Mail and frontend configuration

- Use Laravel `Mail` with existing Mailgun transport/dependency; do not switch to Mailjet or Resend.
- Add `FRONTEND_URL`, `FRONTEND_ACTIVATION_PATH`, `MAIL_MAILER=mailgun`, `MAILGUN_DOMAIN`, `MAILGUN_SECRET`, `MAILGUN_ENDPOINT`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` placeholders/defaults to `.env.example`; no real credentials.
- Email includes account-created notice, user name, frontend activation link, expiry, and completion instructions; no password. Build link only from configuration.
- Deployment must configure actual Mailgun credentials and frontend URL in backend environment. Do not edit `.env`.

## Security and compatibility risks

- Existing admin-created users currently have passwords/profiles and default active; preserve those accounts and do not silently convert them. Pending status must be explicit for invitations.
- Teacher uses existing User; NUPTK lookup is not proof of activation and cannot modify active state. Require destination email confirmation to match linked User email; no activation-time email changes.
- Student `nis` is non-null in schema while current store validation emphasizes `nisn`; activation must inspect current request/profile conventions and provide required schema fields without inventing columns. Resolve exact required student identifiers in tests from existing schema and validation before coding.
- Mentor existing profile migration makes `nomor_surat_balasan` nullable despite old validation requiring it; do not require this during activation unless current product rules confirm it.
- Use generic delivery errors; never expose token hashes, raw tokens, or mail credentials.
- Do not add a public company listing or unrelated profile API unless existing endpoints are insufficient and activation frontend demonstrably requires one.

## Implementation order and verification

1. Recheck branch/worktree before any edit; inspect current final migration/schema and existing profile request constraints; confirm PHP/Composer availability without installing anything.
2. Implement additive metadata migration, model/config updates, and Mail mailable/template.
3. Implement invitation request/controller logic per role; ensure transaction+mail failure leaves no successful invitation; add resend for pending only.
4. Implement token-check and atomic activation on existing auth endpoint; validate role-specific fields, lock/recheck token, update existing Guru only, create Student/Mentor profiles as appropriate, reject role/email/relationship overrides.
5. Update safe `UserResource`, routes/middleware/throttling, and existing security tests.
6. Add feature tests with `Mail::fake()` for admin authorization, user pending/login denial, invite email/link, duplicate email/NUPTK cases, teacher existing account remaining pending, resend rotation/no duplicate, token invalid/expired/used/replay, profile validation and transaction rollback, password hash, successful login, immutable role/email/relationships, and mail failure rollback.
7. Run focused activation tests, then full test suite; run project lint/typecheck commands if defined. Report failures separately if unrelated; never claim unrun tests pass.

**No implementation, project mutation, dependency installation, migration execution, commit, or push until user approves this plan.**

## Approval status

User approved the profile responsibility decisions and explicitly confirmed teacher activation uses existing account: the account remains pending until teacher opens the invitation, completes data, and sets password. Await approval of this complete plan before implementation.
