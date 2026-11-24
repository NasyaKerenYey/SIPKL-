# SIPKL Backend Planning — Audit, Architecture, and Roadmap

## Purpose and boundaries

Produce an implementation-ready design for the SIPKL backend while preserving the existing Laravel application and its models/migrations. Scope begins after official PKL placement: attendance, leave, daily journals, project progress, mentor verification, teacher monitoring, and final assessment. Pre-placement applications and paperwork are explicitly out of scope. This plan does not authorize implementation or edits to application source. The user will approve before implementation.

The API serves both web frontend (Inertia.js React) and native mobile app clients. Use a unified REST JSON API with Sanctum token authentication; no separate mobile-specific endpoints unless demonstrated necessity. Mobile and web share the same contract, response format, validation, and authorization.

## Confirmed decisions

- Deployment is single-school for now; retain `sekolah_id` ownership boundaries on school-scoped records so future multi-school support is possible without assuming tenant isolation now.
- Every active placement has one active supervising teacher and one active primary mentor. Changes create assignment-history records; previous mentor/teacher activity remains attributable.
- A student can have sequential placement records in the same PKL period when moved: close the old placement (never delete it), create a new placement, and ensure there is no more than one active company placement at a time. The active-company view returns exactly the current company, not old and new companies together.
- A mentor has exactly one active company in v1. If the mentor moves companies, preserve historical placement assignment; authorization is based on the mentor's currently active company plus the placement assignment period.
- Checkout remains `pending` after scheduled end. At 23:59 in the company's timezone, an idempotent job changes an unfilled checkout to `missed` (“Tidak Absen Pulang”); a checkout at/before scheduled end is `on_time` (“Diisi Tepat Waktu”), while one after scheduled end but before 23:59 is `late_attend` (“Terlambat Absen Pulang”).
- WFO attendance requires photo evidence and location; store evidence privately. WFH has no GPS/photo requirement unless configured as a company policy.
- No public registration; admins create and manage accounts.
- Student placement applications are explicitly out of scope. In real practice students may propose a company directly to a teacher at school, but SIPKL starts only after the school has formally decided the placement. An admin records that official placement; no `pengajuan_pkl` workflow, approval endpoint, or student company-proposal page is built.
- The user supplied a broader proposed full-project blueprint in `.kilo/plans/PLANNING.md`. It contains useful frontend/Inertia and API-prop ideas, but conflicts with this SIPKL scope in important areas: public student placement applications, pre-PKL paperwork, teacher journal comments/verification, journal deadlines, public storage, and treating attendance as a single status. The current request explicitly excludes the pre-placement application/approval flow and defines mentor-owned journal verification, teacher read-only monitoring, no automatic journal deadline lock, and private evidence. Treat those as binding; the broader blueprint remains reference-only and must not expand scope.
- Keep existing User and profile tables/models, correcting defects rather than replacing them.
- Preserve placements, attendance, journals, and assessment history; no destructive cascade for business-history records.

## Phase 1 — Verified codebase audit

### Current project and architecture

- Laravel Framework `^13.17`, PHP `^8.3`, Sanctum `^4.0`; dependencies in `composer.json:8-22`. PHP/Composer runtime could not be verified because shell command execution was denied by workspace policy.
- Conventional Laravel 13 application with `app/Models`, `app/Http/Controllers`, `database/migrations`, `routes`, `config`, and modern bootstrap configuration (`bootstrap/app.php:8-22`). Existing controller-based HTTP API; no domain/service/repository layering yet. Do not introduce repositories or service abstractions without demonstrated complexity.
- `.env.example:23` defaults to SQLite; database config is configurable. Queue/cache/session use database defaults (`.env.example:30-40`). Sanctum bearer token migration exists.
- Only API endpoints are `/api/user`, `POST /api/v1/login`, `POST /api/v1/logout`, and `GET /api/v1/me` (`routes/api.php:7-17`). API exception responses are JSON-configured (`bootstrap/app.php:18-21`).
- Existing core models: User, Siswa, Guru, Sekolah, Perusahaan, Mentor, Admin. Existing migrations cover these identities plus cache, jobs, and Sanctum tokens. No placement/PKL period, schedule, attendance, leave, journal, project, assessment, notification, or audit business entities found.
- User has role and active flag; `User` has Sanctum, hash cast, and profile relations for student/teacher (`app/Models/User.php:15-43`). Profile models use separate tables.
- GitHub URL `https://github.com/ZrHBbii/KaryaKelas.git` returned 404 via read-only fetch. The local repository at `D:\laragon\www\sipkl-api` was accessible; the stated external repositories were not verified. Do not claim audit of remote/current upstream or frontend.

### What is sound / reusable

- Single `users` authentication table with role-specific profile tables is viable for this scale and fits Sanctum.
- Unique user foreign keys on student/teacher/admin/mentor profile tables support one profile per account.
- School and company records are already separated from person profiles; company has coordinates and radius concepts.
- Laravel validation, Eloquent, transactions, database FKs, Sanctum, private filesystem storage, queues, and built-in test tooling can support requirements without extra packages.

### Defects requiring correction before feature work

1. Migration ordering is unsafe: students and teachers reference `sekolahs` before its creation; mentors reference `perusahaans` before creation. Fix migration order or create additive corrective migrations before fresh install/deployment. Do not rewrite migrations already applied in shared environments without a migration strategy.
2. Invalid schema builder usage: `->required()` appears in `users`, `siswas`, `sekolahs`, and `perusahaans` migrations. Laravel columns are non-null by default; remove invalid calls in a safe migration-history strategy.
3. Five model `#[Fillable]` attributes pass multiple scalar args rather than an array (`Admin.php:9`, `Guru.php:9`, `Mentor.php:9`, `Perusahaan.php:9`, `Siswa.php:9`).
4. Relationship defects: `Guru::guru()` self-references incorrectly and should represent user/school relations; Siswa lacks school relation; User lacks admin/mentor profile relations; Sekolah lacks admin relation. `Guru` bug at `app/Models/Guru.php:12-15`.
5. Company radius column names disagree and are both misspelled: migration `radius_absensei` (`2026_11_19_024602_create_perusahaans_table.php:24`) versus fillable `radiu_absensi` (`app/Models/Perusahaan.php:9`).
6. Account deletion behavior is inconsistent across profile FKs; for a monitoring system, disable accounts and preserve business records, rather than cascaded deletion of identity-linked records.
7. Auth response contract is inconsistent; `me()` puts User in `message`; token key is `token-type`; invalid login uses `messages` while success uses `message` (`AuthController.php:25-48,61-66`). Profile is not loaded. Login does not throttle; token expiry/policy is not evident. `currentAccessToken()->delete()` should safely handle supported token guards.
8. No authorization beyond Sanctum authentication. No RBAC/ownership middleware/policies; no closed-registration enforcement in current routes (there is no registration route, which is appropriate, but admin-managed account APIs remain absent).
9. Existing model fillables, casts, and relationships are incomplete; factory lacks role/default active state; no business factories or meaningful SIPKL tests were found. Authentication and relation tests absent.
10. Database migration order/invalid methods mean a fresh install may fail before feature implementation. Migration state and shared-environment status are unknown.

### Missing components

- Placement history and period/school-year boundaries; teacher/mentor assignments.
- Company schedule configuration and version/history; workday/holiday calendar.
- Attendance check-in/out, exception status, corrections, leave/early-leave approvals, and daily absence processing.
- Journal, verification comments, bulk verification; project tracking.
- Assessment rubric/subscores, finalization and emergency evidence.
- Role/ownership policies, admin account management endpoints, consistent API resources/errors.
- Private attachment handling, notifications, audit log, scheduler/queue operational policy.
- Domain tests, API contract tests, authorization/IDOR tests, and deployment/migration documentation.

## Phase 2 — Proposed application architecture

Use a modular monolith, Laravel-native and proportionate to the current codebase:

- `Http/Controllers/Api/V1`: transport, authentication boundary, status codes; thin controllers.
- `Http/Requests`: validation and authorization context (with policies remaining authoritative).
- `Http/Resources`: stable, explicit API response projections; never serialize sensitive model columns directly.
- `Policies` (plus small role middleware if useful): RBAC plus row ownership and active assignment checks.
- `Models`: persistence relationships, casts, scopes; avoid embedding multi-step workflow behavior in controllers.
- `Actions` or focused application services only for transactional workflows (placement transfer, attendance submission/correction, journal bulk verification, assessment finalization). Avoid generic repositories.
- `Enums`: stable domain states; database strings/check constraints or constrained strings chosen for cross-DB portability. Define allowed transitions in application logic.
- `Jobs`/`Notifications`: deferred delivery and daily absence processing; commands scheduled idempotently.
- `config/sipkl.php`: policy thresholds such as minimum journal description and photo/file limits; avoid scattering magic values.
- Keep routes versioned under `/api/v1`; add endpoints by module. Use standard JSON shape `{data, meta}` and `{message, errors}` with explicit API Resources; use 401, 403/404 for unauthorized ownership according to anti-enumeration policy, 409 for state conflicts, 422 validation, 429 throttling.

Authentication: Sanctum personal access tokens for SPA/mobile clients; no public signup. Admin-created accounts receive random/temporary credentials and must set password via a secure one-time flow (decision below). Enforce login throttling, account active check, token expiry/revocation policy, password hashing, and avoid returning passwords/token hashes. Keep `users.role` initially rather than adding a permissions package; roles are fixed four and abilities are coarse. Policies enforce both role and ownership.

Mobile compatibility: The REST API serves both web (Inertia.js) and native mobile app equally. Token-based auth is stateless and mobile-friendly. Multipart file uploads, pagination, and JSON responses work identically for both clients. Mobile apps should handle image capture, GPS coordinates from native APIs, and offline queueing if needed; server validates and stores evidence with the same security rules. CORS configuration permits authorized origins; mobile may use direct API calls without Inertia middleware.

Files: local private disk in development; production private object storage (S3-compatible) behind Laravel Storage. Store metadata (`disk`, opaque key, MIME, size, hash, uploader, timestamps), never public URL. Validate extension + detected MIME + size, randomize object key, authorize download via controller/signed short-lived access; antivirus scan is recommended if infrastructure supports it. Transactional file writes need cleanup on rollback/failure.

Errors/logging/audit: JSON exception rendering; do not expose stack traces/SQL. Structured Laravel logs with request/correlation ID; redact secrets/coordinates/photo metadata where not required. Append-only audit records for account/placement/assignment changes, attendance corrections, verification, emergency finalization; actor, action, entity, timestamp, reason, minimal before/after snapshot. Avoid storing sensitive attachment contents in audit.

Transactions and concurrency: `DB::transaction` around state transitions and related writes; row locks or uniqueness constraints to guard duplicate daily attendance/assignment and concurrent bulk approvals. Idempotency keys for externally retried attendance requests are optional but recommended for mobile networks. Use server UTC timestamps and a defined school/company timezone for day-boundary calculations.

## Phase 3 — Proposed data architecture

Existing `users`, `siswas`, `gurus`, `admins`, `sekolahs`, `perusahaans`, `mentors` are retained and corrected. Add tables only after confirming the deployed schema/migration state.

### Core tables and constraints

| Table | Purpose/key fields | Integrity guidance |
|---|---|---|
| `pkl_periods` | School period/year; id, sekolah_id, name, start/end dates, status | End >= start; unique school/name; period is the cohort boundary |
| `placements` | One placement per student-company-period segment; id, siswa_id, pkl_period_id, perusahaan_id, start/end, status `active/moved/terminated/completed`, change reason/time, created_by | Keep records; no cascading delete; indexes on student/status/period and company/status |
| `placement_assignments` | Teacher/mentor responsibility history; id, placement_id, user/profile reference, role (`teacher/mentor`), start/end, reason, assigned_by | Exactly one active assignment of each role per placement (enforce with transaction and DB-specific partial unique or generated active key; validate app too); preserve old assignment |
| `company_work_schedules` | Company schedule configuration history; company_id, effective dates, mode, timezone, grace minutes, radius, active revision | One effective configuration per company/time; weekdays and per-day shifts in child rows; prevent overlapping effective ranges |
| `company_schedule_days` | Weekday, is_workday, start/end, optional break | Unique schedule revision + weekday; support overnight policy only if confirmed |
| `company_holidays` | Local holiday dates, label, created_by | Unique company/date; company-level closure overrides attendance expectation |
| `attendance_days` | Daily attendance summary per placement; id, placement_id, local_date, check-in/out server timestamps and coordinates, distance, statuses, flags, evidence references, correction metadata | Unique placement/local_date. Keep separate dimensions: arrival (`on_time/late`), location review (`within_radius/outside_radius/pending`), checkout (`on_time/late_attend/pending/missed`), and daily resolution (`present/leave/absent/holiday`). This preserves morning presence when checkout is missing. |
| `attendance_events` | Immutable event ledger for check-in/out/correction; actor, server timestamp, claimed coordinates, calculated distance, status, evidence_id, reason | Useful for preserving corrections and preventing edits from erasing original evidence; daily summary is projection |
| `leave_requests` | Placement, date/range, category (`sick/permission/school_dispensation`), reason, evidence, status, mentor decision actor/time/reason | Require evidence; overlap rules; pending request does not suppress absence permanently—daily processor must defer/finalize after cutoff/pending resolution policy |
| `early_leave_requests` | Placement/date, requested time, reason, status, approved by/time; associated attendance day | Approval required; check at least one journal for that local day before finalizing early checkout |
| `attachments` | Private file metadata polymorphic owner or explicit entity FK; uploader | Use explicit ownership validation; polymorphic FK has no DB FK, so prefer explicit references or attachment-link table if integrity is priority |
| `daily_journals` | Placement, local_date, description, status (`pending/approved/revision_required`), submitted/verified timestamps, verifier assignment/user | Unique placement/date unless multiple entries/day confirmed; approved lock enforced in policy and transition action; minimum length; duplicate-content normalized hash/check |
| `journal_reviews` | Journal, reviewer, decision, technical comment, timestamps | Append review history; bulk operation records per row and returns per-item outcomes |
| `projects` | Placement, title, description, status, start/end, created_by | Ownership through placement; student edits according to project policy |
| `project_updates` | Project, author, date/time, progress percent, note, evidence, status | Append-only history; progress 0-100; update chronology and visibility scoped by placement |
| `assessment_schemes` | Period/school scoring weights and max values/version | Validate weights sum to 100 or use explicit formula; freeze scheme on evaluation start |
| `assessments` | Placement, scheme, status, calculated total, finalized_at, finalizer | Unique per placement/scheme; completion rules; immutable after finalization except audited emergency path |
| `assessment_scores` | Assessment, category (`technical/industry_attitude/academic/report`), score, evaluator, comment, submitted_at | Unique assessment/category; actor category authorized by role; decimal precision/range |
| `assessment_finalizations` | Assessment, actor/admin, reason, evidence attachment, source (`normal/emergency`), timestamp | Emergency path requires evidence and mandatory reason; append-only |
| `notifications` | Laravel database notifications initially | Avoid duplicate notification via event/idempotency key where needed |
| `audit_logs` | Actor, action, entity type/id, reason, request id, minimal before/after, timestamp | Append-only; indexes actor/entity/time; restrict access |

Existing master data refinements: unique/normalized email; `users.role` constrained to four values; account active/disabled timestamps; mentor should be company-member history rather than a single permanent `perusahaan_id` if mentors can serve multiple companies or move. Current mentor table has one `perusahaan_id`, so choose an explicit policy before schema finalization. Use soft-delete only for master records if needed; never soft-delete historical monitoring records as a substitute for explicit status.

### ERD (conceptual; existing identity tables shown)

```mermaid
erDiagram
    SEKOLAH ||--o{ SISWA : has
    SEKOLAH ||--o{ GURU : has
    SEKOLAH ||--o{ ADMIN : has
    USER ||--o| SISWA : profile
    USER ||--o| GURU : profile
    USER ||--o| MENTOR : profile
    USER ||--o| ADMIN : profile
    PERUSAHAAN ||--o{ MENTOR : employs
    SEKOLAH ||--o{ PKL_PERIOD : defines
    SISWA ||--o{ PLACEMENT : participates
    PKL_PERIOD ||--o{ PLACEMENT : groups
    PERUSAHAAN ||--o{ PLACEMENT : hosts
    PLACEMENT ||--o{ PLACEMENT_ASSIGNMENT : responsibility_history
    GURU ||--o{ PLACEMENT_ASSIGNMENT : supervises
    MENTOR ||--o{ PLACEMENT_ASSIGNMENT : mentors
    PERUSAHAAN ||--o{ WORK_SCHEDULE : configures
    WORK_SCHEDULE ||--o{ SCHEDULE_DAY : contains
    PERUSAHAAN ||--o{ COMPANY_HOLIDAY : closes
    PLACEMENT ||--o{ ATTENDANCE_DAY : tracks
    ATTENDANCE_DAY ||--o{ ATTENDANCE_EVENT : records
    PLACEMENT ||--o{ LEAVE_REQUEST : requests
    PLACEMENT ||--o{ EARLY_LEAVE_REQUEST : requests
    PLACEMENT ||--o{ DAILY_JOURNAL : writes
    DAILY_JOURNAL ||--o{ JOURNAL_REVIEW : reviewed
    PLACEMENT ||--o{ PROJECT : owns
    PROJECT ||--o{ PROJECT_UPDATE : progresses
    PLACEMENT ||--o| ASSESSMENT : evaluated
    ASSESSMENT ||--o{ ASSESSMENT_SCORE : contains
    ASSESSMENT ||--o{ ASSESSMENT_FINALIZATION : finalized
```

Relationship cardinalities: profile one-to-one with user; school/company to people/periods/placements one-to-many; student and company have many placements over time, constrained to a single active placement per relevant period; placement to attendance/journal/project/assessment one-to-many (assessment may be one per period); assignment history one-to-many; journal review and project updates append history.

## Phase 4 — Module breakdown

All endpoints below are initial contract candidates; each needs request DTO/rules, response resources, policy and tests. Scope every student operation to authenticated `siswa`'s active or historical placement; teacher scope to active/history assignment; mentor scope to company membership and placement assignment; admin to school boundary.

1. **Authentication & Authorization** — users/tokens. Login/logout/me/password activation. All roles; throttle, inactive lock, ownership context, token revocation; prevent enumeration.
2. **User Management** — users/profile tables. Admin CRUD/activation/reset; closed registration. Transactionally create user + exactly one role profile; unique email/identity IDs; disable rather than delete.
3. **School Management** — school records. Admin read/configure school; protect NPSN uniqueness and referenced school history.
4. **Company Management** — company, schedules, membership. Admin master CRUD; mentor modifies own company's schedule/holiday only. Validate location/radius, active placements, prevent destructive delete.
5. **Mentor Management** — mentor profile/company membership and assignment history. Admin manage; mentor sees own account and assigned students only. Company change never changes historical authorship.
6. **Student Management** — student profile and teacher scope. Admin manage; student sees self; teacher sees assigned students; unique NIS; no cross-school disclosure.
7. **Placement Management** — periods, placements, assignments. Admin create/change/transfer/terminate; enforce dates, active-placement uniqueness and assignment history. Move closes old placement and creates distinct new placement; no history transfer/deletion.
8. **Work Schedule** — effective schedule versions, weekday shifts, holidays. Mentor manages company config; admin oversees. Validate timezone, ranges, overlap, WFO location/radius; changes should not rewrite historic attendance interpretation.
9. **Attendance** — daily records/events. Student check-in/out/recap; mentor validates/corrects; teacher read-only for assigned students; admin oversight. Server timestamps, unique day, Haversine, WFO evidence, late threshold, cutoff, forgotten checkout. Out-of-radius is review status, not rejection.
10. **Permission/Leave** — leave/early-leave requests and attachments. Student submit/cancel while pending; mentor review assigned company; admin read. Require evidence and decision reason; overlaps and pending cutoff handling explicit.
11. **Daily Journals** — journal and reviews. Student create/edit pending/revision; mentor individual/bulk approve/revise; teacher read-only assigned. Lock approved journals permanently, minimum description, normalized duplicate check, no auto-deadline lock.
12. **Project Monitoring** — project/update. Student maintain progress; mentor/teacher monitor scoped; admin oversight. Range, chronology, evidence; avoid overwriting update history.
13. **Journal Verification** — review workflow subset or service boundary of journal module; per-item review transaction and bulk result list; partial failures explicit; concurrency prevents double decision.
14. **Assessment & Grading** — scheme, scores, finalization. Mentor technical/attitude only; teacher academic/report only; admin emergency finalize with official PDF/physical evidence. Lock final result, score ranges/weights, completeness rules, audit exception.
15. **Dashboard & Reporting** — read-only aggregates for each role; filter scopes before aggregation, paginate/export safely, avoid N+1 and PII leakage.
16. **File Management** — metadata/storage authorization. Student upload own leave evidence/journal/project; mentor/admin assessment evidence as authorized. Private, MIME/size limits, random keys, authorized retrieval.
17. **Notification** — database notifications first; notify on leave decision, journal feedback, assignment, assessment; queued and idempotent; no sensitive payload beyond access-controlled links.
18. **Audit Log** — append-only sensitive action trail; admin scoped read; immutable correction history. Restrict access; capture reason/actor/context.

## Phase 5 — REST API contract (candidate v1)

Common: all protected routes require `auth:sanctum`; role + ownership policy. JSON keys snake_case. Use pagination for collections. Identifiers are opaque numeric IDs only if access policies prevent IDOR; UUID/ULID is optional defense-in-depth, not a replacement for authorization. Dates `YYYY-MM-DD`; timestamps ISO-8601 UTC. Upload endpoints multipart/form-data. Mutations return `data` plus stable status; 201 creation, 200 updates/actions, 204 deletion only for reversible non-history masters, 401 auth, 403/404 scope, 409 invalid transition, 422 validation, 429 rate limit.

**Mobile app considerations:** The API is client-agnostic. Mobile apps capture GPS coordinates and photos natively, then submit via standard endpoints. CORS is configured for web origins; mobile uses direct HTTP with Bearer token. Response pagination, error codes, and validation messages are identical. Inertia-specific middleware applies only to web routes; mobile calls `/api/v1/*` directly. File uploads use standard multipart; mobile SDKs handle encoding. No separate versioning or payload transformation for mobile unless a breaking change requires it.

| Method + path | Roles | Input / validation | Result / principal failures |
|---|---|---|---|
| POST `/auth/login` | Public | email/password; throttle | user/token; 401 credentials, 403 inactive, 429 |
| POST `/auth/logout` | Any | current token | 204; 401 |
| GET `/auth/me` | Any | — | safe profile+role; 401 |
| POST `/auth/password/activate` | Public one-time token | token, password confirmation | 204; expired/reused 422/409 |
| GET/POST `/admin/users` | Admin | role/profile fields | paginated/create; 403/422 conflict |
| GET/PATCH `/admin/users/{user}` | Admin | allowed fields only | safe user; 404 school boundary |
| POST `/admin/users/{user}/disable` | Admin | reason | disabled; 409 self/critical last admin |
| GET/POST `/admin/companies`, GET/PATCH `/admin/companies/{company}` | Admin | master details | company; unique/active-placement conflict |
| GET/PATCH `/mentor/company/schedule` | Mentor | timezone, mode, grace, radius, effective dates, weekdays | schedule revision; 403 wrong company/422 overlap |
| POST `/mentor/company/holidays`, DELETE `/mentor/company/holidays/{holiday}` | Mentor/Admin | local date/label | holiday; 409 past attendance policy |
| GET/POST `/admin/periods` | Admin | name/date/status | period; overlap/date validation |
| GET/POST `/admin/placements` | Admin | student, period, company, teacher, mentor, start date | placement; 409 active duplicate |
| GET `/placements/{placement}` | Student/Teacher/Mentor/Admin | — | scoped placement; 404 outside scope |
| POST `/admin/placements/{placement}/transfer` | Admin | new company/mentor/teacher, date, reason | closes old + creates new atomically; 409 dates/state |
| POST `/admin/placements/{placement}/terminate` | Admin | effective date, reason | terminated; 409 already closed |
| POST `/admin/placements/{placement}/assignments` | Admin | user, role, start date, reason | assignment history; 422 wrong company/school |
| GET `/student/attendance` | Student | date range/page | own records; 422 range |
| POST `/student/attendance/check-in` | Student | latitude, longitude, evidence file for WFO, idempotency key | server timestamp + late/radius status; 409 duplicate/no active shift, 422 geo/evidence |
| POST `/student/attendance/{day}/check-out` | Student | latitude/longitude and WFO evidence | server timestamp; `on_time` through scheduled end (“Diisi Tepat Waktu”), otherwise `late_attend` (“Terlambat Absen Pulang”) until local-day cutoff; 409 absent/already checked out/after cutoff |
| POST `/student/attendance/{day}/early-leave` | Student | requested time/reason | pending request; 409 no check-in |
| GET `/mentor/attendance` | Mentor | date/company/placement filters | scoped attendance; 404 hidden scope |
| PATCH `/mentor/attendance/{day}/validate` | Mentor | decision/reason | review state; 409 final/unauthorized |
| PATCH `/mentor/attendance/{day}/correct` | Mentor | corrected values/reason | append correction event; audited |
| POST `/student/leave-requests` | Student | category/date range/reason/evidence | 201 pending; 422 missing evidence/overlap |
| GET `/student/leave-requests` | Student | date/status | own requests |
| PATCH `/mentor/leave-requests/{request}/decision` | Mentor | approve/reject/reason | decision; 409 already decided/wrong company |
| POST `/student/journals` | Student | local_date, description, optional evidence | pending journal; 409 duplicate date, 422 length/identical |
| GET/PATCH `/student/journals/{journal}` | Student | description/evidence | edit only pending/revision; 403 other owner, 409 approved |
| GET `/mentor/journals` | Mentor | date/status/student filters | assigned company journals |
| POST `/mentor/journals/{journal}/review` | Mentor | decision/comment | review event; 409 already approved/invalid state |
| POST `/mentor/journals/bulk-review` | Mentor | journal_ids[], decision, comment | per-item success/failure; 422 cap/invalid IDs; no cross-company access |
| GET/POST `/student/projects` | Student | project details | own-placement project; policy on count/ownership |
| POST `/student/projects/{project}/updates` | Student | progress, note, evidence | append update; 422 progress bounds |
| GET `/teacher/projects`, `/mentor/projects` | Teacher/Mentor | filters | scoped project progress |
| POST `/admin/assessments/{placement}/emergency-finalize` | Admin | scores, reason, official evidence | finalized with emergency audit; 409 incomplete/duplicate |
| GET `/student/assessments` | Student | — | own released result only |
| GET `/teacher/placements/{placement}/assessment` | Teacher | — | scoped scores/result |
| PUT `/teacher/assessments/{assessment}/scores/academic` | Teacher | academic/report scores/comments | partial component; 403 assignment, 409 finalized |
| PUT `/mentor/assessments/{assessment}/scores/industry` | Mentor | technical/attitude scores/comments | partial component; 403 placement company, 409 finalized |
| POST `/assessments/{assessment}/finalize` | authorized evaluator/workflow | — | normal finalize only when complete; 409 incomplete |
| GET `/admin/dashboard`, `/teacher/dashboard`, `/mentor/dashboard`, `/student/dashboard` | Corresponding role | optional date/period | aggregate scoped data |
| GET `/admin/audit-logs` | Admin | actor/entity/date filters | paginated; no write endpoint |
| GET `/files/{attachment}` | owner/scoped reviewer | — | authorized stream; 404 unauthorized/missing |

Example attendance response:
```json
{
  "data": {
    "id": 45,
    "local_date": "2026-11-23",
    "check_in_at": "2026-11-23T01:08:10Z",
    "check_out_at": null,
    "status": "outside_radius",
    "distance_meters": 842,
    "review_status": "pending",
    "mentor_note": null
  }
}
```

## Phase 6 — Business logic and edge cases

Use state transitions and transaction boundaries; never permit role-only access without resource scope.

| Scenario | Required validation/process | Result/history/access |
|---|---|---|
| Student has sequential placements | Close prior placement with moved/terminated status, effective date/reason; create new placement transactionally; disallow overlapping active ranges | Old attendance/journals remain tied to old placement; student sees own history, new company sees new placement only |
| Mentor changes | Close assignment, open new primary mentor assignment on effective date | Existing events retain author; old mentor loses current actions but history remains attributed |
| Student transferred company | Admin only; ensure old placement end < new start (or same-day policy defined); do not move child records | Old/new company sees only their placement; no duplicate active placement |
| Student terminated | Admin reason/date; close placement; disable actions after effective boundary; retain history | Records not deleted; 409 on new submissions |
| Duplicate check-in/out | Unique placement/date + row lock/idempotency check; reject duplicate action | 409; original event retained |
| Late arrival | Server timestamp converted into company timezone; compare effective schedule and grace | mark late; do not trust client time |
| Outside-radius WFO | Haversine against version effective on attendance date; permit record with pending mentor review, collect location/photo | status outside_radius, not rejected; mentor can resolve/correct with reason |
| WFH/hybrid | Resolve expected mode by schedule/date; apply coordinates/evidence only on WFO day; Hybrid must identify scheduled mode per shift | configuration history remains; reject unsupported/missing mode rather than guessing |
| Leave pending at cutoff | Require evidence; at 23:59 create/retain `pending_leave`, not Alpa; after mentor decision reconcile to approved leave or Alpa when rejected, with an audit event | dashboard flags unresolved; student is not treated as absent until decision |
| No attendance or leave by 23:59 | Idempotent daily job with company timezone, schedule/holiday/placement check; skip nonworkdays and holidays | create absent record/event once; late-arriving valid leave handled by explicit correction trail |
| Checkout on time or late | Compare server checkout timestamp in company timezone against the effective scheduled end time. Before/at scheduled end, set checkout status `on_time` (label shown to users: “Diisi Tepat Waktu”); after scheduled end, accept checkout and set `late_attend` (“Terlambat Absen Pulang”). Before cutoff and without checkout, retain `pending`; after the local-day cutoff, set `missed` unless an approved early-leave workflow applies. Never fabricate checkout time or remove check-in. | Daily attendance remains present/late based on check-in; mentor correction requires reason and audit record. |
| Early departure | Student request, mentor approval; require at least one journal for local date before finalizing early departure/checkout; use policy if journal submitted later | pending request does not modify attendance; approval/decision audited |
| Mentor correction | Authorized active/appropriate historical assignment; require reason; append correction event and retain original facts | corrected summary updated with actor/time; teacher read-only, admin audit visibility |
| Journal approved then student edits | lock check in policy/action and atomic update; approved status immutable to student; mentor may append correction/reopen only if policy added | 409, audit; approval remains final otherwise |
| Bulk review | Validate maximum batch size and every journal under mentor scope; per-record transaction/locking; all-or-nothing is not required if API returns item outcomes | no cross-company leaks; record each decision, expose partial success |
| Teacher queries unrelated student | Scope database query by active/historical teacher assignment before object lookup/aggregation | 404 or empty list; never rely on UI filters |
| Mentor queries another company | Join through placement + current/allowed assignment and company membership | 404; company-wide mentor membership does not automatically grant placement action unless assigned policy says so |
| Incomplete assessment | Validate required components and permitted evaluators; weights/scale fixed by assessment scheme | draft/partial state; student sees no unreleased result |
| Mentor inactive at deadline | Admin emergency finalization requires official evidence, reason, complete scores; actor/source logged; no spoofing mentor identity | finalization source emergency, no deletion/overwrite of partial scores; admin's authority only |
| Schedule changed after attendance | Resolve schedule revision effective on local date, preserve snapshot/revision reference | past attendance status not recalculated silently |
| Company deactivated | block new placement; retain existing records; define existing placement resolution | historical views remain |
| DST/timezone/day boundary | Persist UTC instants, local date and timezone/revision used; schedule service handles daylight-saving and ambiguous/nonexistent times | no client-time authority; daily job idempotent by local date |
| File replacement/removal | only owner and before workflow lock; secure cleanup/retention; validate content and authorized access | no public storage; preserve evidence required for decided requests |

### Attendance state design recommendation

Avoid forcing unrelated facts into one status enum. Keep arrival, location review, checkout, and day-resolution status as separate fields. Checkout is `on_time` when server time is at/before scheduled end, displayed as “Diisi Tepat Waktu”; a checkout after scheduled end but before the local-day cutoff is accepted as `late_attend`, displayed as “Terlambat Absen Pulang”. With no checkout before cutoff, keep it `pending`; after the local-day cutoff mark `missed`, retaining the morning check-in and its arrival status. Mentor corrections require a reason and append-only event. `absent` is created by an idempotent job after local cutoff, excluding holidays/nonworkdays and unresolved pending leave; pending leave becomes `pending_leave` rather than Alpa until mentor decision.

### Scoring decision needed

Do not hardcode grade formula until school decides component scales/weights, rounding, pass threshold, and whether incomplete category scores block release. Recommend versioned assessment scheme (e.g. four scored components with configurable weights summing to 100), freeze on first submitted score, and compute totals server-side using decimal arithmetic.

## Phase 7 — Implementation roadmap (after user approval)

Each phase includes tests before advancing; preserve and review current migration history first.

1. **Baseline stabilization** — inspect actual PHP/Composer/runtime, migration table and target DB; correct invalid schema/migration order safely, fix Fillable attrs and model relationships, normalize company radius field, define repeatable migrations. Files: current migration files (or corrective migrations), existing models. Tests: fresh DB migrate, model relation/fillable tests. DoD: fresh install and existing deployment upgrade both safe.
2. **API/auth/access foundations** — response resources, requests, login throttling/token policy, profile serialization, policies, role/ownership helper and closed admin-created accounts. Configure CORS for web; ensure mobile can authenticate via token header without Inertia middleware. Files: auth controller, API routes, bootstrap middleware, CORS config, new requests/resources/policies/tests. DoD: role, inactive, cross-owner IDOR tests pass; mobile token auth verified.
3. **Master data and placements** — period, placement, assignment history, account CRUD, school/company/mentor/user relation refinements. DoD: transactional move/terminate/reassignment tests; no business-history cascade.
4. **Schedules/calendar and private files** — schedule revisions, day shifts, holidays, attachment metadata/storage, company config policy. DoD: overlap/timezone/file security tests.
5. **Attendance and leave** — attendance event/daily projection, check-in/out, Haversine, late, outside-radius, absence job, leave/early-leave decisions and corrections. DoD: duplicate/concurrent/idempotent, timezone, WFO/WFH, cutoff and history tests.
6. **Journals and verification** — journal CRUD/state transitions, duplicate detection, reviews/bulk actions. DoD: approval immutability, cross-company bulk scoping, partial outcomes tests.
7. **Projects and progress** — project/update history and role-scoped monitoring. DoD: ownership, progress validation, read-only teacher tests.
8. **Assessment and dashboards/reporting** — scoring scheme/finalization/emergency evidence, role-specific aggregates and exports. DoD: formula/range/completeness, emergency audit, scope and privacy tests.
9. **Notifications/audit/production hardening** — queued notifications, append-only audit queries, rate limiting, structured logging, storage/backup/scheduler operations. DoD: idempotent jobs, no secrets in logs, policy review and full regression.

Every phase should include request validation tests, success/error contract tests, authorization tests across all four roles, and DB integrity/concurrency cases. Add seeders only for non-production/dev/test; do not seed default privileged credentials in production.

## Testing strategy

- Unit: Haversine boundary calculation, schedule resolver/timezones, lateness/grace, score formula/rounding, journal normalization/duplicate comparison, state transitions.
- Feature/API: login/logout/inactive/throttle, admin-only user creation, scope and IDOR for each role, validation/error schema, private file delivery, CRUD workflows.
- Database: fresh migration and upgrade path; unique daily attendance, no overlapping active placements/assignments, FK restrictions, transaction rollback on transfer/finalization failure.
- Concurrency: duplicate check-in, simultaneous journal approval, leave decision races, bulk review, daily absent job repeated execution.
- Security: mass assignment, SQL injection-safe query patterns, file MIME/size/path traversal, token revocation, authorization on attachment retrieval, PII/sensitive response and logs.
- Regression acceptance: complete one student journey: admin placement → student attendance/leave/journal/project → mentor review → teacher monitoring → both assessment roles → student released result.

## Security design

- Sanctum authentication; hashed passwords; closed registration; throttled login and recovery; account deactivation/token revocation.
- Enforce role plus school/company/placement/assignment ownership in policies and query scopes. Apply scope before fetching object to reduce IDOR enumeration.
- Explicit request allowlists; no direct model mass assignment from arbitrary input; server-side timestamps and score calculations.
- Parameterized Eloquent/query builder; validate sort/filter allowlists; database unique/FK constraints and transactions.
- Private file storage with randomized keys, MIME/size validation, authorization on every read, no user-controlled paths; never treat GPS/photo as incontrovertible proof.
- Audit attendance corrections, placement/assignment changes, journal decisions, assessment submissions/finalizations and emergency actions. Preserve history; admin emergency path has evidence and reason.
- Rate-limit login, upload, attendance and expensive reporting; paginate/filter; use queue for notifications and daily absence jobs.
- Configure CORS for authorized web origins. Mobile apps bypass CORS by calling API directly with token header; validate origin via token ownership, not CORS. Treat mobile file uploads, GPS coordinates, and photos with the same validation and security as web submissions.

## Technical risks and recommendations

- **High: local/remote repository mismatch.** The provided backend GitHub returned 404. Confirm repository access or provide a clone/export if additional upstream source matters. Frontend was not audited.
- **High: migration state unknown.** Timestamp ordering and invalid `required()` may make initial install fail. Determine if migrations have run/shared before editing; do not mutate applied migration history carelessly.
- **High: workflow rules unresolved.** Define hybrid day selection, transfer effective boundary, journal entry count per day, project limits, and assessment release/finalization formula. Resolved for v1: one active company per mentor; pending leave at cutoff remains `pending_leave`; checkout is pending through scheduled end and may be submitted until 23:59 local time, then becomes missed if still empty.
- **Moderate: DB engine.** SQLite default may not expose production-engine FK/index/locking behavior. Confirm MySQL/PostgreSQL deployment before final constraint strategy; test migrations on target engine.
- **Moderate: privacy/retention.** Define retention period for GPS/photos/medical evidence, access and deletion obligations, and student result release policy.
- **Moderate: schedule history.** Effective dating and timezone are needed so retroactive config changes do not rewrite previously computed attendance.
- **Moderate: broad scope.** Implement in dependency order and keep initial notifications/reporting simple.

## Unresolved questions (not blocking concept design, must decide before affected implementation)

1. External repository access: confirm correct backend URL/access; local audit only is verified.
2. Existing migrations: have any run in shared/dev/production databases? Which DB engine/version is deployment target?
3. Mentor company membership is resolved: one active company per mentor in v1; confirm whether company transfer of mentor needs a separate effective-dated membership table or is handled by restricted administrative profile update while preserving placement assignments.
4. Leave vs absent cutoff is resolved: `pending_leave` at 23:59 stays provisional until mentor decision.
5. Checkout cutoff is resolved: 23:59 company local time; `on_time` through scheduled end, `late_attend` thereafter, then `missed`. Confirm whether overnight shifts are out of scope for v1.
6. Hybrid: how is WFO/WFH determined per student/day (company schedule or mentor/student selection)?
7. Journal: exactly one entry per placement per local date, or multiple allowed? Define minimum character count and duplicate normalization method.
8. Assessment: score range, component weights, rounding, pass threshold, completeness, and result release timing.
9. Project: can each placement have multiple projects? Who creates/edits project records and how is progress represented?
10. Data retention: GPS, attendance photos, leave/medical attachments, audit logs, and account records.
11. Password activation/reset and MFA expectations for staff roles.
12. Single-school currently confirmed; `sekolah_id` denormalization/tenant-key strategy needs explicit choice when placement model is added.

## Output coverage against requested format

This planning artifact includes executive summary via purpose/boundaries and decisions; codebase audit/current architecture; proposed architecture; database design/ERD/relations; module breakdown; role scope; API candidate contract; business logic and edge cases; security; roadmap; test strategy; risks; unresolved decisions. It is a design proposal, not an implementation authorization.
