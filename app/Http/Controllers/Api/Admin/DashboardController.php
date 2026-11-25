<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Models\AttendanceDay;
use App\Models\DailyJournal;
use App\Models\LeaveRequest;
use App\Models\Placement;
use App\Models\Project;
use Carbon\Carbon;
use Illuminate\Http\Request;

class DashboardController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahId = $this->userSchoolId($request);

        $placementQuery = Placement::whereHas('pklPeriod', function ($q) use ($sekolahId) {
            $q->where('sekolah_id', $sekolahId);
        });

        $totalPlacements = $placementQuery->count();
        $activePlacements = $placementQuery->where('status', 'active')->count();

        $today = Carbon::today()->format('Y-m-d');

        $attendanceQuery = AttendanceDay::whereHas('placement.pklPeriod', function ($q) use ($sekolahId) {
            $q->where('sekolah_id', $sekolahId);
        });

        $totalAttendance = $attendanceQuery->count();
        $todayAttendance = $attendanceQuery->whereDate('local_date', $today)->count();
        $presentToday = AttendanceDay::whereHas('placement.pklPeriod', function ($q) use ($sekolahId) {
            $q->where('sekolah_id', $sekolahId);
        })->whereDate('local_date', $today)
            ->where('daily_status', 'present')->count();
        $absentToday = AttendanceDay::whereHas('placement.pklPeriod', function ($q) use ($sekolahId) {
            $q->where('sekolah_id', $sekolahId);
        })->whereDate('local_date', $today)
            ->where('daily_status', 'absent')->count();
        $leaveToday = AttendanceDay::whereHas('placement.pklPeriod', function ($q) use ($sekolahId) {
            $q->where('sekolah_id', $sekolahId);
        })->whereDate('local_date', $today)
            ->where('daily_status', 'leave')->count();

        $pendingLeave = LeaveRequest::whereHas('placement.pklPeriod', function ($q) use ($sekolahId) {
            $q->where('sekolah_id', $sekolahId);
        })->where('status', 'pending')->count();

        $pendingJournals = DailyJournal::whereHas('placement.pklPeriod', function ($q) use ($sekolahId) {
            $q->where('sekolah_id', $sekolahId);
        })->where('status', 'pending')->count();

        $totalProjects = Project::whereHas('placement.pklPeriod', function ($q) use ($sekolahId) {
            $q->where('sekolah_id', $sekolahId);
        })->count();

        return $this->successResponse([
            'total_placements' => $totalPlacements,
            'active_placements' => $activePlacements,
            'total_attendance' => $totalAttendance,
            'today_attendance' => $todayAttendance,
            'present_today' => $presentToday,
            'absent_today' => $absentToday,
            'leave_today' => $leaveToday,
            'pending_leave_requests' => $pendingLeave,
            'pending_journals' => $pendingJournals,
            'total_projects' => $totalProjects,
            'date' => $today,
        ]);
    }
}
