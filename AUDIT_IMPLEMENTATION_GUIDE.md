# Audit Log Implementation Guide

## Overview
This document provides implementation patterns for adding audit logging to all remaining controller endpoints in the SIPKL backend application.

## Implementation Pattern

### 1. Add AuditService import to controller
```php
use App\Services\AuditService;
```

### 2. For CREATE operations
```php
public function store(Request $request)
{
    // ... create logic ...
    
    AuditService::log(
        $request->user()->id,
        'role.entity.created',  // e.g., 'admin.company.created'
        EntityClass::class,
        $entity->id,
        $request->input('reason', null),
        null,  // no before state
        null,  // no after state needed for simple creates
        $request
    );
    
    return $this->successResponse(...);
}
```

### 3. For UPDATE operations
```php
public function update(Request $request, Entity $entity)
{
    $before = $entity->toArray();
    
    // ... update logic ...
    
    $after = $entity->fresh()->toArray();
    
    AuditService::log(
        $request->user()->id,
        'role.entity.updated',  // e.g., 'mentor.attendance.corrected'
        Entity::class,
        $entity->id,
        $request->input('reason', null),
        $this->sanitizeForAudit($before),
        $this->sanitizeForAudit($after),
        $request
    );
    
    return $this->successResponse(...);
}
```

### 4. For DELETE operations
```php
public function destroy(Request $request, Entity $entity)
{
    $before = $entity->toArray();
    
    // ... delete logic ...
    
    AuditService::log(
        $request->user()->id,
        'role.entity.deleted',
        Entity::class,
        $entity->id,
        $request->input('reason', null),
        $this->sanitizeForAudit($before),
        [],
        $request
    );
    
    return $this->successResponse(...);
}
```

### 5. For specialized actions
```php
public function decide(Request $request, LeaveRequest $leaveRequest)
{
    $before = $leaveRequest->toArray();
    
    // ... decision logic ...
    
    $after = $leaveRequest->fresh()->toArray();
    
    AuditService::log(
        $request->user()->id,
        'mentor.leave_request.decided',
        LeaveRequest::class,
        $leaveRequest->id,
        $request->input('decision_reason', null),
        $this->sanitizeForAudit($before),
        $this->sanitizeForAudit($after),
        $request
    );
    
    return $this->successResponse(...);
}
```

## Action Naming Convention

Format: `{role}.{entity}.{action}`

### Admin Actions
- `admin.user.created`, `admin.user.updated`, `admin.user.deleted`
- `admin.school.created`, `admin.school.updated`, `admin.school.deleted`
- `admin.company.created`, `admin.company.updated`, `admin.company.deleted`
- `admin.mentor.created`, `admin.mentor.updated`, `admin.mentor.deleted`
- `admin.teacher.created`, `admin.teacher.updated`, `admin.teacher.deleted`
- `admin.student.created`, `admin.student.updated`, `admin.student.deleted`
- `admin.period.created`, `admin.period.updated`, `admin.period.deleted`
- `admin.placement.created`, `admin.placement.transferred`, `admin.placement.terminated`
- `admin.schedule.created`, `admin.schedule.updated`, `admin.schedule.deleted`
- `admin.holiday.created`, `admin.holiday.deleted`
- `admin.assessment.created`, `admin.assessment.emergency_finalized`, `admin.assessment.released`
- `admin.assessment_scheme.created`, `admin.assessment_scheme.updated`

### Student Actions
- `student.attendance.check_in`, `student.attendance.check_out`
- `student.leave_request.created`, `student.leave_request.deleted`
- `student.early_leave_request.created`, `student.early_leave_request.deleted`
- `student.journal.created`, `student.journal.updated`, `student.journal.deleted`
- `student.project.created`, `student.project.updated`, `student.project.deleted`
- `student.project_update.created`

### Mentor Actions
- `mentor.attendance.validated`, `mentor.attendance.corrected`
- `mentor.leave_request.decided`
- `mentor.early_leave_request.decided`
- `mentor.journal.reviewed`, `mentor.journal.bulk_reviewed`
- `mentor.assessment.scores_submitted`, `mentor.assessment.finalized`
- `mentor.schedule.created`, `mentor.schedule.updated`
- `mentor.holiday.created`, `mentor.holiday.deleted`

### Teacher Actions
- `teacher.assessment.scores_submitted`, `teacher.assessment.finalized`

### System Actions
- `system.user.password_activated`
- `system.daily_absence.processed`
- `system.attendance.auto_missed`
- `system.leave_request.auto_resolved`

## Sensitive Data to Sanitize

The `sanitizeForAudit()` helper in BaseController already sanitizes:
- `password`
- `remember_token`
- `activation_token`
- `nisn`
- `nip`
- `nuptk`
- `nik`
- `check_in_latitude`, `check_in_longitude`
- `check_out_latitude`, `check_out_longitude`
- `latitude`, `longitude`

Add more fields as needed for your use case.

## Testing

After implementing audit logging:

1. Run tests to ensure no regression:
   ```bash
   php artisan test
   ```

2. Manually verify audit logs are being created:
   ```bash
   php artisan tinker
   >>> \App\Models\AuditLog::latest()->take(5)->get();
   ```

3. Check audit log via API:
   ```
   GET /api/admin/audit-logs
   ```

## Password Activation Flow Usage

### Admin creates user:
```bash
POST /api/admin/users
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "temporary123",
  "role": "siswa",
  ...
}
```

Response includes activation_token (send this to user via email/manual).

### User activates account:
```bash
POST /auth/password/activate
{
  "token": "{activation_token_from_admin}",
  "password": "newSecurePassword123",
  "password_confirmation": "newSecurePassword123"
}
```

Returns 204 on success. User can then login with their new password.

## Notes

- Always pass the `$request` object as the last parameter to `AuditService::log()`
- Use `$this->sanitizeForAudit()` for before/after snapshots to avoid logging sensitive data
- The correlation ID is automatically captured from the middleware
- Audit logs are append-only and cannot be modified
- Only admins can view audit logs via `GET /api/admin/audit-logs`

## Next Steps

1. Implement audit logging for remaining Admin controllers
2. Implement audit logging for Student controllers
3. Implement audit logging for Mentor controllers
4. Implement audit logging for Teacher controllers
5. Add audit logging to ProcessDailyAbsence job
6. Update SESSION_PROGRESS.md with completion status
7. Run full test suite to verify no regressions
