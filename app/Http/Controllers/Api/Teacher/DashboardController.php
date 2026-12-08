<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Models\AttendanceDay;
use App\Models\DailyJournal;
use App\Models\Placement;
use App\Models\Project;
use Carbon\Carbon;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $guru = $user->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $placementQuery = Placement::where('teacher_id', $guru->id);

        $totalPlacements = $placementQuery->count();
        $activePlacements = $placementQuery->where('status', 'active')->count();

        $today = Carbon::today()->format('Y-m-d');

        $attendanceQuery = AttendanceDay::whereHas('placement', function ($q) use ($guru) {
            $q->where('teacher_id', $guru->id);
        });

        $totalAttendance = $attendanceQuery->count();
        $todayAttendance = $attendanceQuery->whereDate('local_date', $today)->count();
        $presentToday = AttendanceDay::whereHas('placement', function ($q) use ($guru) {
            $q->where('teacher_id', $guru->id);
        })->whereDate('local_date', $today)
            ->where('daily_status', 'present')->count();
        $absentToday = AttendanceDay::whereHas('placement', function ($q) use ($guru) {
            $q->where('teacher_id', $guru->id);
        })->whereDate('local_date', $today)
            ->where('daily_status', 'absent')->count();
        $leaveToday = AttendanceDay::whereHas('placement', function ($q) use ($guru) {
            $q->where('teacher_id', $guru->id);
        })->whereDate('local_date', $today)
            ->where('daily_status', 'leave')->count();

        $pendingJournals = DailyJournal::whereHas('placement', function ($q) use ($guru) {
            $q->where('teacher_id', $guru->id);
        })->where('status', 'pending')->count();

        $totalProjects = Project::whereHas('placement', function ($q) use ($guru) {
            $q->where('teacher_id', $guru->id);
        })->count();

        return response()->json([
            'data' => [
                'total_placements' => $totalPlacements,
                'active_placements' => $activePlacements,
                'total_attendance' => $totalAttendance,
                'today_attendance' => $todayAttendance,
                'present_today' => $presentToday,
                'absent_today' => $absentToday,
                'leave_today' => $leaveToday,
                'pending_journals' => $pendingJournals,
                'total_projects' => $totalProjects,
                'date' => $today,
            ],
        ]);
    }
}
