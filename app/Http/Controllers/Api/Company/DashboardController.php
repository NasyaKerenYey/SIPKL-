<?php

namespace App\Http\Controllers\Api\Company;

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
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $companyId = $perusahaan->id;
        $totalPlacements = Placement::where('perusahaan_id', $companyId)->count();
        $activePlacements = Placement::where('perusahaan_id', $companyId)->where('status', 'active')->count();

        $today = Carbon::today()->format('Y-m-d');

        $attendanceQuery = AttendanceDay::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $companyId));
        $totalAttendance = (clone $attendanceQuery)->count();
        $todayAttendance = (clone $attendanceQuery)->whereDate('local_date', $today)->count();
        $presentToday = (clone $attendanceQuery)->whereDate('local_date', $today)->where('daily_status', 'present')->count();
        $absentToday = (clone $attendanceQuery)->whereDate('local_date', $today)->where('daily_status', 'absent')->count();
        $leaveToday = (clone $attendanceQuery)->whereDate('local_date', $today)->where('daily_status', 'leave')->count();

        $pendingLeave = LeaveRequest::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $companyId))
            ->where('status', 'pending')
            ->count();

        $pendingJournals = DailyJournal::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $companyId))
            ->where('status', 'pending')
            ->count();

        $totalProjects = Project::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $companyId))->count();

        return response()->json([
            'data' => [
                'perusahaan' => [
                    'id' => $perusahaan->id,
                    'nama' => $perusahaan->nama,
                    'pic_nama' => $perusahaan->pic_nama,
                    'pic_jabatan' => $perusahaan->pic_jabatan,
                ],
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
            ],
        ]);
    }
}