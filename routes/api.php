<?php

use App\Http\Controllers\Api\Admin\AssessmentController as AdminAssessmentController;
use App\Http\Controllers\Api\Admin\AssessmentSchemeController as AdminAssessmentSchemeController;
use App\Http\Controllers\Api\Admin\AuditLogController as AdminAuditLogController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\GuruController;
use App\Http\Controllers\Api\Admin\LeaveController as AdminLeaveController;
use App\Http\Controllers\Api\Admin\MentorController;
use App\Http\Controllers\Api\Admin\PerusahaanController;
use App\Http\Controllers\Api\Admin\PklPeriodController;
use App\Http\Controllers\Api\Admin\PlacementController;
use App\Http\Controllers\Api\Admin\ReportController as AdminReportController;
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
use App\Http\Controllers\Api\Mentor\PlacementController as MentorPlacementController;
use App\Http\Controllers\Api\Mentor\ReportController as MentorReportController;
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
use App\Http\Controllers\Api\Teacher\PlacementController as TeacherPlacementController;
use App\Http\Controllers\Api\Teacher\ReportController as TeacherReportController;
use App\Http\Controllers\Api\Teacher\ProjectController as TeacherProjectController;
use Illuminate\Http\Request;
use App\Http\Controllers\Api\Company\AssessmentController as CompanyAssessmentController;
use App\Http\Controllers\Api\Company\AttendanceController as CompanyAttendanceController;
use App\Http\Controllers\Api\Company\DashboardController as CompanyDashboardController;
use App\Http\Controllers\Api\Company\JournalController as CompanyJournalController;
use App\Http\Controllers\Api\Company\LeaveController as CompanyLeaveController;
use App\Http\Controllers\Api\Company\PlacementController as CompanyPlacementController;
use App\Http\Controllers\Api\Company\ProjectController as CompanyProjectController;
use App\Http\Controllers\Api\Company\ReportController as CompanyReportController;
use App\Http\Controllers\Api\Company\ScheduleController as CompanyScheduleController;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/v1/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
Route::get('/v1/activation/inspect', [AuthController::class, 'inspectActivation'])->middleware('throttle:30,1');
Route::post('/v1/activate', [AuthController::class, 'activate'])->middleware('throttle:10,1');
Route::get('/v1/login-help', [AuthController::class, 'loginHelp'])->middleware('throttle:30,1');

Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::get('/v1/active-period', [AuthController::class, 'activePeriod']);
    Route::post('/v1/logout', [AuthController::class, 'logout']);
    Route::get('/v1/me', [AuthController::class, 'me']);
    Route::match(['put', 'patch'], '/v1/profile', [AuthController::class, 'updateProfile']);
    Route::post('/v1/profile/avatar', [AuthController::class, 'uploadAvatar']);
    Route::delete('/v1/profile/avatar', [AuthController::class, 'deleteAvatar']);
    Route::post('/v1/change-password', [AuthController::class, 'changePassword']);
    Route::get('/files/{attachment}', [FileController::class, 'show']);
});

Route::middleware(['auth:sanctum', 'active', 'role:admin'])->prefix('admin')->group(function () {
    Route::post('users/{user}/reset-password', [UserController::class, 'resetPassword']);
    Route::post('users/{user}/resend-activation', [UserController::class, 'resendActivation']);
    Route::post('users/{user}/avatar', [UserController::class, 'uploadUserAvatar']);
    Route::patch('users/{user}/status', [UserController::class, 'toggleStatus']);
    Route::post('siswa/import-csv', [UserController::class, 'importSiswaCsv']);
    Route::apiResource('users', UserController::class)->except(['destroy']);

    Route::apiResource('sekolahs', SekolahController::class)->except(['destroy']);
    Route::apiResource('perusahaans', PerusahaanController::class)->except(['destroy']);
    Route::apiResource('mentors', MentorController::class)->except(['destroy']);
    Route::apiResource('guru', GuruController::class)->except(['destroy']);
    Route::apiResource('siswa', SiswaController::class)->except(['destroy']);
    Route::post('periods/{period}/close-and-deactivate', [PklPeriodController::class, 'closeAndDeactivate']);
    Route::get('periods/{period}/export-csv', [PklPeriodController::class, 'exportCsv']);
    Route::apiResource('periods', PklPeriodController::class)->except(['destroy']);

    Route::get('companies/{company}/schedules', [AdminScheduleController::class, 'index']);
    Route::post('companies/{company}/schedules', [AdminScheduleController::class, 'store']);
    Route::put('companies/{company}/schedules/{schedule}', [AdminScheduleController::class, 'update']);
    Route::post('companies/{company}/holidays', [AdminScheduleController::class, 'storeHoliday']);
    Route::delete('companies/{company}/holidays/{holiday}', [AdminScheduleController::class, 'destroyHoliday']);

    Route::patch('placements/{placement}/teacher', [PlacementController::class, 'changeTeacher']);
    Route::patch('placements/{placement}/mentor', [PlacementController::class, 'changeMentor']);
    Route::post('placements/{placement}/transfer', [PlacementController::class, 'transfer']);
    Route::post('placements/{placement}/terminate', [PlacementController::class, 'terminate']);
    Route::post('placements/{placement}/complete', [PlacementController::class, 'complete']);
    Route::apiResource('placements', PlacementController::class)->except(['destroy']);

    Route::apiResource('assessment-schemes', AdminAssessmentSchemeController::class)->except(['destroy']);
    Route::get('assessments', [AdminAssessmentController::class, 'index']);
    Route::post('assessments', [AdminAssessmentController::class, 'store']);
    Route::get('assessments/{assessment}', [AdminAssessmentController::class, 'show']);
    Route::post('assessments/{placement}/emergency-finalize', [AdminAssessmentController::class, 'emergencyFinalize']);
    Route::post('assessments/{assessment}/release', [AdminAssessmentController::class, 'release']);

    Route::get('leave-requests', [AdminLeaveController::class, 'index']);
    Route::get('leave-requests/{leaveRequest}', [AdminLeaveController::class, 'show']);
    Route::get('early-leave-requests', [AdminLeaveController::class, 'indexEarlyLeave']);
    Route::get('early-leave-requests/{earlyLeaveRequest}', [AdminLeaveController::class, 'showEarlyLeave']);

    Route::get('projects', [AdminProjectController::class, 'index']);
    Route::get('projects/{project}', [AdminProjectController::class, 'show']);

    Route::get('audit-logs', [AdminAuditLogController::class, 'index']);
    Route::get('reports', [AdminReportController::class, 'index']);
    Route::post('reports/{report}/decide', [AdminReportController::class, 'decide']);

    Route::get('dashboard', [AdminDashboardController::class, 'index']);
});

Route::middleware(['auth:sanctum', 'active', 'role:siswa'])->prefix('student')->group(function () {
    Route::get('attendance', [StudentAttendanceController::class, 'index']);
    Route::post('attendance/check-in', [StudentAttendanceController::class, 'checkIn']);
    Route::post('attendance/check-out', [StudentAttendanceController::class, 'checkOut']);
    Route::post('attendance/{attendanceDay}/check-out', [StudentAttendanceController::class, 'checkOut']);
    Route::post('attendance/{attendanceDay}/early-leave', [StudentLeaveController::class, 'storeEarlyLeave']);

    Route::get('leave-requests', [StudentLeaveController::class, 'index']);
    Route::post('leave-requests', [StudentLeaveController::class, 'store']);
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

    Route::get('dashboard', [StudentDashboardController::class, 'index']);
});

$companyRoutes = function () {
    Route::get('placements', [CompanyPlacementController::class, 'index']);
    Route::patch('placements/{placement}/supervisor', [CompanyPlacementController::class, 'updateSupervisor']);

    Route::get('attendance', [CompanyAttendanceController::class, 'index'])->middleware('throttle:30,1');
    Route::patch('attendance/{attendanceDay}/validate', [CompanyAttendanceController::class, 'validate'])->middleware('throttle:10,1');
    Route::post('attendance/bulk-validate', [CompanyAttendanceController::class, 'bulkValidate']);
    Route::patch('attendance/{attendanceDay}/correct', [CompanyAttendanceController::class, 'correct'])->middleware('throttle:10,1');

    Route::get('leave-requests', [CompanyLeaveController::class, 'index'])->middleware('throttle:30,1');
    Route::get('leave-requests/{leaveRequest}', [CompanyLeaveController::class, 'show']);
    Route::patch('leave-requests/{leaveRequest}/decision', [CompanyLeaveController::class, 'decide'])->middleware('throttle:10,1');
    Route::get('early-leave-requests', [CompanyLeaveController::class, 'indexEarlyLeave']);
    Route::patch('early-leave-requests/{earlyLeaveRequest}/decision', [CompanyLeaveController::class, 'decideEarlyLeave'])->middleware('throttle:10,1');

    Route::get('journals', [CompanyJournalController::class, 'index']);
    Route::post('journals/{journal}/review', [CompanyJournalController::class, 'review']);
    Route::post('journals/bulk-review', [CompanyJournalController::class, 'bulkReview']);

    Route::get('assessments', [CompanyAssessmentController::class, 'index']);
    Route::get('placements/{placement}/assessment', [CompanyAssessmentController::class, 'showByPlacement']);
    Route::put('assessments/{assessment}/scores/industry', [CompanyAssessmentController::class, 'submitIndustryScores']);
    Route::post('assessments/{assessment}/finalize', [CompanyAssessmentController::class, 'finalize']);

    Route::get('company/schedule', [CompanyScheduleController::class, 'index']);
    Route::post('company/schedule', [CompanyScheduleController::class, 'store']);
    Route::patch('company/schedule', [CompanyScheduleController::class, 'update']);
    Route::get('company/holidays', [CompanyScheduleController::class, 'indexHolidays']);
    Route::post('company/holidays', [CompanyScheduleController::class, 'storeHoliday']);
    Route::delete('company/holidays/{holiday}', [CompanyScheduleController::class, 'destroyHoliday']);

    Route::get('projects', [CompanyProjectController::class, 'index']);
    Route::get('projects/{project}', [CompanyProjectController::class, 'show']);
    Route::post('projects/{project}/review', [CompanyProjectController::class, 'review']);

    Route::get('reports', [CompanyReportController::class, 'index']);
    Route::post('reports', [CompanyReportController::class, 'store']);
    Route::post('reports/{report}/additional-data', [CompanyReportController::class, 'sendAdditionalData']);

    Route::get('dashboard', [CompanyDashboardController::class, 'index'])->middleware('throttle:20,1');
};

Route::middleware(['auth:sanctum', 'active', 'role:perusahaan,dudi,mentor'])->prefix('company')->group($companyRoutes);
Route::middleware(['auth:sanctum', 'active', 'role:perusahaan,dudi,mentor'])->prefix('mentor')->group($companyRoutes);

Route::middleware(['auth:sanctum', 'active', 'role:guru'])->prefix('teacher')->group(function () {
    Route::get('placements', [TeacherPlacementController::class, 'index']);
    Route::get('assessments', [TeacherAssessmentController::class, 'index']);
    Route::get('placements/{placement}/assessment', [TeacherAssessmentController::class, 'showByPlacement']);
    Route::put('assessments/{assessment}/scores/academic', [TeacherAssessmentController::class, 'submitAcademicScores']);
    Route::post('assessments/{assessment}/finalize', [TeacherAssessmentController::class, 'finalize']);

    Route::get('attendance', [TeacherAttendanceController::class, 'index']);

    Route::get('journals', [TeacherJournalController::class, 'index']);

    Route::get('projects', [TeacherProjectController::class, 'index']);
    Route::get('projects/{project}', [TeacherProjectController::class, 'show']);

    Route::get('reports', [TeacherReportController::class, 'index']);
    Route::post('reports/{report}/request-data', [TeacherReportController::class, 'requestAdditionalData']);
    Route::post('reports/{report}/forward', [TeacherReportController::class, 'forwardToAdmin']);

    Route::get('dashboard', [TeacherDashboardController::class, 'index']);
});
