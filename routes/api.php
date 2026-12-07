<?php

use App\Http\Controllers\Api\Admin\AssessmentController as AdminAssessmentController;
use App\Http\Controllers\Api\Admin\AssessmentSchemeController as AdminAssessmentSchemeController;
use App\Http\Controllers\Api\Admin\AuditLogController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\GuruController;
use App\Http\Controllers\Api\Admin\LeaveController as AdminLeaveController;
use App\Http\Controllers\Api\Admin\MentorController;
use App\Http\Controllers\Api\Admin\PerusahaanController;
use App\Http\Controllers\Api\Admin\PklPeriodController;
use App\Http\Controllers\Api\Admin\PlacementController;
use App\Http\Controllers\Api\Admin\ProjectController as AdminProjectController;
use App\Http\Controllers\Api\Admin\ScheduleController as AdminScheduleController;
use App\Http\Controllers\Api\Admin\SekolahController;
use App\Http\Controllers\Api\Admin\SiswaController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\FileController;
use App\Http\Controllers\Api\Mentor\AssessmentController as MentorAssessmentController;
use App\Http\Controllers\Api\Mentor\AttendanceController as MentorAttendanceController;
use App\Http\Controllers\Api\Mentor\DashboardController as MentorDashboardController;
use App\Http\Controllers\Api\Mentor\JournalController as MentorJournalController;
use App\Http\Controllers\Api\Mentor\LeaveController as MentorLeaveController;
use App\Http\Controllers\Api\Mentor\ProjectController as MentorProjectController;
use App\Http\Controllers\Api\Mentor\ScheduleController as MentorScheduleController;
use App\Http\Controllers\Api\Student\AssessmentController as StudentAssessmentController;
use App\Http\Controllers\Api\Student\AttendanceController as StudentAttendanceController;
use App\Http\Controllers\Api\Student\DashboardController as StudentDashboardController;
use App\Http\Controllers\Api\Student\JournalController as StudentJournalController;
use App\Http\Controllers\Api\Student\LeaveController as StudentLeaveController;
use App\Http\Controllers\Api\Student\ProjectController as StudentProjectController;
use App\Http\Controllers\Api\Student\ProjectUpdateController as StudentProjectUpdateController;
use App\Http\Controllers\Api\Teacher\AssessmentController as TeacherAssessmentController;
use App\Http\Controllers\Api\Teacher\AttendanceController as TeacherAttendanceController;
use App\Http\Controllers\Api\Teacher\DashboardController as TeacherDashboardController;
use App\Http\Controllers\Api\Teacher\JournalController as TeacherJournalController;
use App\Http\Controllers\Api\Teacher\ProjectController as TeacherProjectController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum')->middleware('throttle:10,1');

Route::post('/v1/login', [AuthController::class, 'login'])->middleware(['throttle:5,1', 'correlation-id']);
Route::get('/auth/activation/check', [AuthController::class, 'checkActivationToken'])->middleware(['throttle:10,1', 'correlation-id']);
Route::post('/auth/password/activate', [AuthController::class, 'activate'])->middleware(['throttle:10,1', 'correlation-id']);

Route::middleware(['auth:sanctum', 'active', 'correlation-id'])->group(function () {
    Route::post('/v1/logout', [AuthController::class, 'logout']);
    Route::get('/v1/me', [AuthController::class, 'me']);
    Route::get('/files/{attachment}', [FileController::class, 'show'])->middleware('throttle:60,1');
});

Route::middleware(['auth:sanctum', 'active', 'role:admin', 'correlation-id'])->prefix('admin')->group(function () {
    Route::post('users/bulk-invite-teachers', [UserController::class, 'bulkInviteTeachers'])->middleware('throttle:10,1');
    Route::post('users/{user}/resend-activation', [UserController::class, 'resendActivation'])->middleware('throttle:10,1');
    Route::apiResource('users', UserController::class);
    Route::apiResource('sekolahs', SekolahController::class);
    Route::apiResource('perusahaans', PerusahaanController::class);
    Route::apiResource('mentors', MentorController::class);
    Route::apiResource('guru', GuruController::class);
    Route::apiResource('siswa', SiswaController::class);
    Route::apiResource('periods', PklPeriodController::class);

    // Company Schedules & Holidays
    Route::get('companies/{company}/schedules', [AdminScheduleController::class, 'index']);
    Route::post('companies/{company}/schedules', [AdminScheduleController::class, 'store']);
    Route::post('companies/{company}/holidays', [AdminScheduleController::class, 'storeHoliday']);
    Route::delete('companies/{company}/holidays/{holiday}', [AdminScheduleController::class, 'destroyHoliday']);

    // Placements
    Route::post('placements/{placement}/transfer', [PlacementController::class, 'transfer']);
    Route::post('placements/{placement}/terminate', [PlacementController::class, 'terminate']);
    Route::apiResource('placements', PlacementController::class);

    // Assessments
    Route::apiResource('assessment-schemes', AdminAssessmentSchemeController::class)->except(['destroy']);
    Route::get('assessments', [AdminAssessmentController::class, 'index']);
    Route::post('assessments', [AdminAssessmentController::class, 'store']);
    Route::get('assessments/{assessment}', [AdminAssessmentController::class, 'show']);
    Route::post('assessments/{placement}/emergency-finalize', [AdminAssessmentController::class, 'emergencyFinalize']);
    Route::post('assessments/{assessment}/release', [AdminAssessmentController::class, 'release']);

    // Leave & Early Leave (Read-only oversight)
    Route::get('leave-requests', [AdminLeaveController::class, 'index']);
    Route::get('leave-requests/{leaveRequest}', [AdminLeaveController::class, 'show']);
    Route::get('early-leave-requests', [AdminLeaveController::class, 'indexEarlyLeave']);
    Route::get('early-leave-requests/{earlyLeaveRequest}', [AdminLeaveController::class, 'showEarlyLeave']);

    // Projects
    Route::get('projects', [AdminProjectController::class, 'index']);
    Route::get('projects/{project}', [AdminProjectController::class, 'show']);

    // Dashboard
    Route::get('dashboard', [AdminDashboardController::class, 'index'])->middleware('throttle:20,1');

    // Audit Logs
    Route::get('audit-logs', [AuditLogController::class, 'index'])->middleware('throttle:20,1');
});

Route::middleware(['auth:sanctum', 'active', 'role:siswa', 'correlation-id'])->prefix('student')->group(function () {
    Route::get('attendance', [StudentAttendanceController::class, 'index'])->middleware('throttle:30,1');
    Route::post('attendance/check-in', [StudentAttendanceController::class, 'checkIn'])->middleware('throttle:10,1');
    Route::post('attendance/{attendanceDay}/check-out', [StudentAttendanceController::class, 'checkOut'])->middleware('throttle:10,1');
    Route::post('attendance/{attendanceDay}/early-leave', [StudentLeaveController::class, 'storeEarlyLeave'])->middleware('throttle:10,1');

    Route::get('leave-requests', [StudentLeaveController::class, 'index'])->middleware('throttle:30,1');
    Route::post('leave-requests', [StudentLeaveController::class, 'store'])->middleware('throttle:10,1');
    Route::get('leave-requests/{leaveRequest}', [StudentLeaveController::class, 'show']);
    Route::delete('leave-requests/{leaveRequest}', [StudentLeaveController::class, 'destroy']);

    Route::get('early-leave-requests', [StudentLeaveController::class, 'indexEarlyLeave']);
    Route::delete('early-leave-requests/{earlyLeaveRequest}', [StudentLeaveController::class, 'destroyEarlyLeave']);

    Route::get('journals', [StudentJournalController::class, 'index']);
    Route::post('journals', [StudentJournalController::class, 'store']);
    Route::get('journals/{journal}', [StudentJournalController::class, 'show']);
    Route::patch('journals/{journal}', [StudentJournalController::class, 'update']);

    Route::get('assessments', [StudentAssessmentController::class, 'index']);

    Route::get('projects', [StudentProjectController::class, 'index']);
    Route::post('projects', [StudentProjectController::class, 'store']);
    Route::get('projects/{project}', [StudentProjectController::class, 'show']);
    Route::patch('projects/{project}', [StudentProjectController::class, 'update']);
    Route::post('projects/{project}/updates', [StudentProjectUpdateController::class, 'store']);

    // Dashboard
    Route::get('dashboard', [StudentDashboardController::class, 'index'])->middleware('throttle:20,1');
});

Route::middleware(['auth:sanctum', 'active', 'role:mentor', 'correlation-id'])->prefix('mentor')->group(function () {
    Route::get('attendance', [MentorAttendanceController::class, 'index'])->middleware('throttle:30,1');
    Route::patch('attendance/{attendanceDay}/validate', [MentorAttendanceController::class, 'validate'])->middleware('throttle:10,1');
    Route::patch('attendance/{attendanceDay}/correct', [MentorAttendanceController::class, 'correct'])->middleware('throttle:10,1');

    Route::get('leave-requests', [MentorLeaveController::class, 'index'])->middleware('throttle:30,1');
    Route::get('leave-requests/{leaveRequest}', [MentorLeaveController::class, 'show']);
    Route::patch('leave-requests/{leaveRequest}/decision', [MentorLeaveController::class, 'decide'])->middleware('throttle:10,1');
    Route::get('early-leave-requests', [MentorLeaveController::class, 'indexEarlyLeave']);
    Route::patch('early-leave-requests/{earlyLeaveRequest}/decision', [MentorLeaveController::class, 'decideEarlyLeave'])->middleware('throttle:10,1');

    Route::get('journals', [MentorJournalController::class, 'index']);
    Route::post('journals/{journal}/review', [MentorJournalController::class, 'review']);
    Route::post('journals/bulk-review', [MentorJournalController::class, 'bulkReview']);

    Route::get('assessments', [MentorAssessmentController::class, 'index']);
    Route::get('placements/{placement}/assessment', [MentorAssessmentController::class, 'showByPlacement']);
    Route::put('assessments/{assessment}/scores/industry', [MentorAssessmentController::class, 'submitIndustryScores']);
    Route::post('assessments/{assessment}/finalize', [MentorAssessmentController::class, 'finalize']);

    Route::get('company/schedule', [MentorScheduleController::class, 'index']);
    Route::post('company/schedule', [MentorScheduleController::class, 'store']);
    Route::patch('company/schedule', [MentorScheduleController::class, 'update']);
    Route::get('company/holidays', [MentorScheduleController::class, 'indexHolidays']);
    Route::post('company/holidays', [MentorScheduleController::class, 'storeHoliday']);
    Route::delete('company/holidays/{holiday}', [MentorScheduleController::class, 'destroyHoliday']);

    Route::get('projects', [MentorProjectController::class, 'index']);
    Route::get('projects/{project}', [MentorProjectController::class, 'show']);

    // Dashboard
    Route::get('dashboard', [MentorDashboardController::class, 'index'])->middleware('throttle:20,1');
});

Route::middleware(['auth:sanctum', 'active', 'role:guru', 'correlation-id'])->prefix('teacher')->group(function () {
    Route::get('assessments', [TeacherAssessmentController::class, 'index'])->middleware('throttle:30,1');
    Route::get('placements/{placement}/assessment', [TeacherAssessmentController::class, 'showByPlacement']);
    Route::put('assessments/{assessment}/scores/academic', [TeacherAssessmentController::class, 'submitAcademicScores'])->middleware('throttle:10,1');
    Route::post('assessments/{assessment}/finalize', [TeacherAssessmentController::class, 'finalize'])->middleware('throttle:10,1');

    Route::get('attendance', [TeacherAttendanceController::class, 'index'])->middleware('throttle:30,1');

    Route::get('journals', [TeacherJournalController::class, 'index']);

    Route::get('projects', [TeacherProjectController::class, 'index']);
    Route::get('projects/{project}', [TeacherProjectController::class, 'show']);

    // Dashboard
    Route::get('dashboard', [TeacherDashboardController::class, 'index'])->middleware('throttle:20,1');
});
