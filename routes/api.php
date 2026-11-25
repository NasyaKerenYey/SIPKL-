<?php

use App\Http\Controllers\Api\Admin\AdminController;
use App\Http\Controllers\Api\Admin\AssessmentController as AdminAssessmentController;
use App\Http\Controllers\Api\Admin\AssessmentSchemeController as AdminAssessmentSchemeController;
use App\Http\Controllers\Api\Admin\GuruController;
use App\Http\Controllers\Api\Admin\MentorController;
use App\Http\Controllers\Api\Admin\PerusahaanController;
use App\Http\Controllers\Api\Admin\PklPeriodController;
use App\Http\Controllers\Api\Admin\PlacementController;
use App\Http\Controllers\Api\Admin\SekolahController;
use App\Http\Controllers\Api\Admin\SiswaController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Student\AssessmentController as StudentAssessmentController;
use App\Http\Controllers\Api\Student\AttendanceController as StudentAttendanceController;
use App\Http\Controllers\Api\Mentor\AssessmentController as MentorAssessmentController;
use App\Http\Controllers\Api\Mentor\AttendanceController as MentorAttendanceController;
use App\Http\Controllers\Api\Student\JournalController as StudentJournalController;
use App\Http\Controllers\Api\Mentor\JournalController as MentorJournalController;
use App\Http\Controllers\Api\Teacher\AssessmentController as TeacherAssessmentController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/v1/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
Route::post('/v1/register', [AuthController::class, 'register']);

Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::post('/v1/logout', [AuthController::class, 'logout']);
    Route::get('/v1/me', [AuthController::class, 'me']);
});

Route::middleware(['auth:sanctum', 'active', 'role:admin'])->prefix('admin')->group(function () {
    Route::apiResource('users', UserController::class);
    Route::apiResource('sekolahs', SekolahController::class);
    Route::apiResource('perusahaans', PerusahaanController::class);
    Route::apiResource('mentors', MentorController::class);
    Route::apiResource('guru', GuruController::class);
    Route::apiResource('siswa', SiswaController::class);
    Route::apiResource('periods', PklPeriodController::class);
    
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
});

Route::middleware(['auth:sanctum', 'active', 'role:siswa'])->prefix('student')->group(function () {
    Route::get('attendance', [StudentAttendanceController::class, 'index']);
    Route::post('attendance/check-in', [StudentAttendanceController::class, 'checkIn']);
    Route::post('attendance/{attendanceDay}/check-out', [StudentAttendanceController::class, 'checkOut']);
    
    Route::get('journals', [StudentJournalController::class, 'index']);
    Route::post('journals', [StudentJournalController::class, 'store']);
    Route::get('journals/{journal}', [StudentJournalController::class, 'show']);
    Route::patch('journals/{journal}', [StudentJournalController::class, 'update']);

    Route::get('assessments', [StudentAssessmentController::class, 'index']);
});

Route::middleware(['auth:sanctum', 'active', 'role:mentor'])->prefix('mentor')->group(function () {
    Route::get('attendance', [MentorAttendanceController::class, 'index']);
    Route::patch('attendance/{attendanceDay}/validate', [MentorAttendanceController::class, 'validate']);
    Route::patch('attendance/{attendanceDay}/correct', [MentorAttendanceController::class, 'correct']);
    
    Route::get('journals', [MentorJournalController::class, 'index']);
    Route::post('journals/{journal}/review', [MentorJournalController::class, 'review']);
    Route::post('journals/bulk-review', [MentorJournalController::class, 'bulkReview']);

    Route::get('assessments', [MentorAssessmentController::class, 'index']);
    Route::get('placements/{placement}/assessment', [MentorAssessmentController::class, 'showByPlacement']);
    Route::put('assessments/{assessment}/scores/industry', [MentorAssessmentController::class, 'submitIndustryScores']);
    Route::post('assessments/{assessment}/finalize', [MentorAssessmentController::class, 'finalize']);
});

Route::middleware(['auth:sanctum', 'active', 'role:guru'])->prefix('teacher')->group(function () {
    Route::get('assessments', [TeacherAssessmentController::class, 'index']);
    Route::get('placements/{placement}/assessment', [TeacherAssessmentController::class, 'showByPlacement']);
    Route::put('assessments/{assessment}/scores/academic', [TeacherAssessmentController::class, 'submitAcademicScores']);
    Route::post('assessments/{assessment}/finalize', [TeacherAssessmentController::class, 'finalize']);
});
