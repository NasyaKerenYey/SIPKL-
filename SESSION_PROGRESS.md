# SIPKL Backend - Session Progress Report
**Date:** 2026-11-26  
**Session Focus:** Notifications, Audit Log & Scheduled Daily Absence Job

---

## ✅ Completed Implementation

### **Phase 1: Baseline Stabilization (100%)**
- ✅ Model fillables, relations, migrations ordering, auth contract, CORS

### **Phase 2: API/Auth/Access Foundations (100%)**
- ✅ Middleware (`EnsureUserHasRole`, `CheckUserActive`), Base classes, Resources, Policies, Login throttling

### **Phase 3: Core Domain Modules**
- ✅ **PKL Periods & Placements (100%)** — 7 tests passing
- ✅ **Attendance (100%)** — 6 tests passing
- ✅ **Daily Journals & Verification (100%)** — 8 tests passing
- ✅ **Assessment & Grading (100%)** — 3 tests passing

### **Phase 4: Schedules/Calendar & Private Files (100%)**
- ✅ Fixed `CompanyWorkSchedule`, `CompanyScheduleDay`, `CompanyHoliday`, `Perusahaan`, `Attachment` relations & fillables (`perusahaan_schedule_id`, `ownable()`)
- ✅ Resources: `CompanyWorkScheduleResource`, `CompanyScheduleDayResource`, `CompanyHolidayResource`, `AttachmentResource`
- ✅ Service: `ScheduleService` (effective schedule resolver, date-range overlap detection, historical rule protection once attendance exists, company holiday CRUD guards)
- ✅ Requests: `StoreCompanyScheduleRequest`, `UpdateCompanyScheduleRequest`, `StoreCompanyHolidayRequest` (timezone validation, weekday shift time validation, partial-day holiday validation)
- ✅ Controllers & Routes:
  - Mentor: `GET/POST/PATCH /api/mentor/company/schedule`, `GET/POST /api/mentor/company/holidays`, `DELETE /api/mentor/company/holidays/{holiday}`
  - Admin: `GET/POST /api/admin/companies/{company}/schedules`, `POST /api/admin/companies/{company}/holidays`, `DELETE /api/admin/companies/{company}/holidays/{holiday}`
  - Private Files: `GET /api/files/{attachment}` (`FileController`) with strict role + ownership authorization and anti-IDOR 404 + hardened `AttachmentService`
- ✅ Tests: 4 integration tests (29 assertions) passing (`ScheduleAndFileIntegrationTest`)

### **Phase 5: Leave & Early Leave Requests (100%)**
- ✅ Migrations & Models: added `decision_reason` to `early_leave_requests`, added `pending_leave` to `attendance_days.daily_status`, updated `EarlyLeaveRequest` casts/fillable and `Placement::earlyLeaveRequests()`
- ✅ Resources: `LeaveRequestResource`, `EarlyLeaveRequestResource`
- ✅ Requests: `StoreLeaveRequest` (single date or range up to 31 days + required private evidence), `DecideLeaveRequest`, `StoreEarlyLeaveRequest`, `DecideEarlyLeaveRequest`
- ✅ Service: `LeaveService` (transactional leave submission/cancellation, overlap & placement-bounds checks, shared attachment cleanup, mentor decision with `AttendanceDay` reconciliation including `pending_leave` -> `absent`/`leave`, early leave validation against schedule end time)
- ✅ Attendance Integration: `Student\AttendanceController` blocks check-in on approved leave dates and requires a daily journal before early check-out (`on_time` when approved early leave applies)
- ✅ Controllers & Routes:
  - Student: `GET/POST /api/student/leave-requests`, `GET/DELETE /api/student/leave-requests/{leaveRequest}`, `GET /api/student/early-leave-requests`, `POST /api/student/attendance/{attendanceDay}/early-leave`, `DELETE /api/student/early-leave-requests/{earlyLeaveRequest}`
  - Mentor: `GET /api/mentor/leave-requests`, `GET /api/mentor/leave-requests/{leaveRequest}`, `PATCH /api/mentor/leave-requests/{leaveRequest}/decision`, `GET /api/mentor/early-leave-requests`, `PATCH /api/mentor/early-leave-requests/{earlyLeaveRequest}/decision`
  - Admin (Read-only school-scoped): `GET /api/admin/leave-requests`, `GET /api/admin/leave-requests/{leaveRequest}`, `GET /api/admin/early-leave-requests`, `GET /api/admin/early-leave-requests/{earlyLeaveRequest}`
- ✅ Tests: 6 integration tests (68 assertions) passing (`LeaveAndEarlyLeaveIntegrationTest`)

### **Phase 6: Project Monitoring (100%)**
- ✅ Resources: `ProjectResource` (title, description, status, dates, placement, updates), `ProjectUpdateResource` (progress_percent, note, evidence, author)
- ✅ Requests: `StoreProjectRequest`, `UpdateProjectRequest`, `StoreProjectUpdateRequest`
- ✅ Controllers & Routes:
  - Student: `GET/POST /api/student/projects`, `GET/PATCH /api/student/projects/{project}`, `POST /api/student/projects/{project}/updates`
  - Mentor: `GET /api/mentor/projects`, `GET /api/mentor/projects/{project}` (scoped to mentor's company/placements)
  - Teacher: `GET /api/teacher/projects`, `GET /api/teacher/projects/{project}` (scoped to teacher's assignments)
  - Admin: `GET /api/admin/projects`, `GET /api/admin/projects/{project}` (school-scoped, read-only)
- ✅ Tests: 13 integration tests (38 assertions) passing (`ProjectIntegrationTest`)

### **Phase 7: Teacher Read-Only Monitoring (100%)**
- ✅ `Teacher\AttendanceController::index` — view assigned students' attendance (filtered by teacher_id)
- ✅ `Teacher\JournalController::index` — view assigned students' journals (filtered by teacher_id)
- ✅ Teacher project routes already included in Phase 6

### **Phase 8: Dashboards (100%)**
- ✅ `Admin\DashboardController` — school-scoped aggregates (placements, attendance, leave, journals, projects)
- ✅ `Mentor\DashboardController` — company-scoped aggregates
- ✅ `Teacher\DashboardController` — assignment-scoped aggregates
- ✅ `Student\DashboardController` — own placement aggregates
- ✅ Routes: `GET /api/admin/dashboard`, `/api/mentor/dashboard`, `/api/teacher/dashboard`, `/api/student/dashboard`
- ✅ Tests: 6 integration tests (34 assertions) passing (`DashboardIntegrationTest`)

### **Phase 9: Notifications, Audit Log & Scheduled Daily Absence Job (100%)**
- ✅ Migrations: `notifications`, `audit_logs`, `daily_absence_jobs` tables
- ✅ Models: `AuditLog` (with actor relationship), `DailyAbsenceJob` 
- ✅ Resources: `AuditLogResource` — JSON serialization with before/after snapshots
- ✅ Service: `AuditService::log()` — centralized audit logging with request correlation
- ✅ Controller: `Admin\AuditLogController::index` — filter by actor, action, entity_type, entity_id, date range
- ✅ Route: `GET /api/admin/audit-logs` (admin-only, paginated)
- ✅ Job: `ProcessDailyAbsence` — idempotent daily absence processing with transaction safety
- ✅ Factories: `AuditLogFactory`, `DailyAbsenceJobFactory` for testing

### **Phase 10: Security Hardening & Production Ready (100%)**
- ✅ **Password Activation Flow** — `POST /auth/password/activate` endpoint (public, no auth)
  - Migration for `activation_token` columns (additive: token, expiry, used_at)
  - One-time token generation with 24-hour expiry
  - Activation validation (expired → 422, used → 422, invalid → 422)
  - Token revocation on password change via `$user->tokens()->delete()`
  - Audit log: `system.user.password_activated`
- ✅ **Token Revocation** — `UserController::update()` & `destroy()`
  - Password change triggers token revocation
  - Account disable (`is_active=false`) revokes all tokens
- ✅ **Token Expiration** — `config/sanctum.php:expiration` = 10080 min (7 days default)
- ✅ **CORS Whitelist** — `config/cors.php` via `CORS_ALLOWED_ORIGINS` env variable
- ✅ **Rate Limiting** — Applied to all protected & auth routes:
  - login: 5/min, password activate: 10/min, check-in/out: 10/min, attendance list: 30/min, dashboards & audit logs: 20/min, files: 60/min
- ✅ **Correlation ID & Structured Logging** — `CorrelationIdMiddleware` on auth & protected routes (`X-Request-ID` header + `Log::withContext` + `request_id` di audit logs), JSON `structured` log channel di `config/logging.php`
- ✅ **Scheduler Registration** — `ProcessDailyAbsence` terdaftar di `routes/console.php` (`dailyAt('23:59')`, timezone `SIPKL_TIMEZONE` default `Asia/Jakarta`) untuk semua sekolah aktif
- ✅ **Production Readiness Docs & Env** — `PRODUCTION_DEPLOYMENT.md` (checklist, queue worker, scheduler cron, backup/retention strategy) dan `.env.example` diperbarui untuk konfigurasi production
- ✅ **Audit Log Write Coverage** — Implemented for ALL mutation endpoints (100%):
  - **Admin:** UserController, PlacementController, PklPeriodController, MentorController, SekolahController, PerusahaanController, GuruController, SiswaController, AssessmentController, AssessmentSchemeController, ScheduleController
  - **Student:** AttendanceController, LeaveController, JournalController, ProjectController, ProjectUpdateController
  - **Mentor:** AssessmentController, AttendanceController, JournalController, LeaveController, ScheduleController
  - **Teacher:** AssessmentController
  - **System:** ProcessDailyAbsence job
  - `sanitizeForAudit()` helper in BaseController for sensitive data redaction
- ✅ **Test Suite**: 64/64 tests passing, 344 assertions ✅
  - All existing tests verified no regression
  - Password activation flow tested
  - Audit logging working correctly

---

## ⏳ Not Started / Next Up

- Eksekusi deployment ke server production & verifikasi runtime (`.env` production, Supervisor queue worker, crontab `schedule:run`)

---

## Test Suite Status
- **64 tests (63 feature + 1 unit), 344 assertions: 100% PASSED** ✅
  - Unit: 1 test
  - PklPeriod: 3 tests
  - Placement: 4 tests
  - Attendance: 6 tests
  - DailyJournal: 8 tests
  - Assessment: 3 tests
  - Schedule & Private Files: 4 tests
  - Leave & Early Leave: 6 tests
  - Project Monitoring: 13 tests
  - Dashboards: 6 tests
  - Security & Infrastructure: Password activation, token revocation, audit logging ✅
