<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\AttendanceDay;
use App\Models\DailyJournal;
use App\Models\LeaveRequest;
use App\Models\Placement;
use App\Models\Project;
use Carbon\Carbon;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'No active placement found'], 404);
        }

        $today = Carbon::today()->format('Y-m-d');

        $attendanceQuery = AttendanceDay::where('placement_id', $activePlacement->id);
        $totalAttendance = $attendanceQuery->count();
        $presentCount = AttendanceDay::where('placement_id', $activePlacement->id)
            ->where('daily_status', 'present')->count();
        $absentCount = AttendanceDay::where('placement_id', $activePlacement->id)
            ->where('daily_status', 'absent')->count();
        $leaveCount = AttendanceDay::where('placement_id', $activePlacement->id)
            ->where('daily_status', 'leave')->count();

        $todayAttendance = $attendanceQuery->whereDate('local_date', $today)->first();

        $pendingLeave = LeaveRequest::where('placement_id', $activePlacement->id)
            ->where('status', 'pending')->count();

        $pendingJournals = DailyJournal::where('placement_id', $activePlacement->id)
            ->where('status', 'pending')->count();

        $totalProjects = Project::where('placement_id', $activePlacement->id)->count();

        return response()->json([
            'data' => [
                'placement_id' => $activePlacement->id,
                'total_attendance' => $totalAttendance,
                'present_count' => $presentCount,
                'absent_count' => $absentCount,
                'leave_count' => $leaveCount,
                'today_attendance' => $todayAttendance ? [
                    'local_date' => $todayAttendance->local_date->format('Y-m-d'),
                    'daily_status' => $todayAttendance->daily_status,
                    'check_in_status' => $todayAttendance->check_in_status,
                    'checkout_status' => $todayAttendance->checkout_status,
                    'review_status' => $todayAttendance->review_status,
                ] : null,
                'pending_leave_requests' => $pendingLeave,
                'pending_journals' => $pendingJournals,
                'total_projects' => $totalProjects,
                'date' => $today,
            ],
        ]);
    }
}
