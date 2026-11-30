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
            return response()->json([
                'message' => 'Profil siswa belum dilengkapi.',
                'data' => [
                    'placement_id' => null,
                    'penempatan' => null,
                ],
            ], 200);
        }

        $activePlacement = Placement::with([
            'perusahaan.workSchedules' => fn ($q) => $q->with('scheduleDays')->orderByDesc('effective_from'),
            'teacher.user',
            'mentor.user',
            'pklPeriod',
        ])
            ->where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->latest('id')
            ->first();

        if (!$activePlacement) {
            return response()->json([
                'message' => 'Belum ada penempatan PKL aktif.',
                'data' => [
                    'placement_id' => null,
                    'penempatan' => null,
                    'total_attendance' => 0,
                    'present_count' => 0,
                    'absent_count' => 0,
                    'leave_count' => 0,
                    'today_attendance' => null,
                    'pending_leave_requests' => 0,
                    'pending_journals' => 0,
                    'total_projects' => 0,
                    'date' => Carbon::today()->format('Y-m-d'),
                ],
            ], 200);
        }

        $today = Carbon::today()->format('Y-m-d');

        $totalAttendance = AttendanceDay::where('placement_id', $activePlacement->id)->count();
        $presentCount = AttendanceDay::where('placement_id', $activePlacement->id)
            ->where('daily_status', 'present')->count();
        $absentCount = AttendanceDay::where('placement_id', $activePlacement->id)
            ->where('daily_status', 'absent')->count();
        $leaveCount = AttendanceDay::where('placement_id', $activePlacement->id)
            ->where('daily_status', 'leave')->count();

        $todayAttendance = AttendanceDay::where('placement_id', $activePlacement->id)
            ->whereDate('local_date', $today)
            ->first();

        $pendingLeave = LeaveRequest::where('placement_id', $activePlacement->id)
            ->where('status', 'pending')->count();

        $pendingJournals = DailyJournal::where('placement_id', $activePlacement->id)
            ->where('status', 'pending')->count();

        $totalProjects = Project::where('placement_id', $activePlacement->id)->count();

        $company = $activePlacement->perusahaan;
        $schedule = $company?->workSchedules?->first();
        $days = $schedule?->scheduleDays ?? collect();
        $workdays = $days->where('is_workday', true)->sortBy('day_of_week')->values();
        $firstDay = $workdays->first() ?? $days->first();

        $dayNamesMap = [
            0 => 'Minggu',
            1 => 'Senin',
            2 => 'Selasa',
            3 => 'Rabu',
            4 => 'Kamis',
            5 => 'Jumat',
            6 => 'Sabtu',
        ];

        $workdayNames = $workdays
            ->map(fn ($d) => $dayNamesMap[(int) $d->day_of_week] ?? null)
            ->filter()
            ->values()
            ->all();

        if (empty($workdayNames)) {
            $workdayNames = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
        }

        $modeMap = ['wfo' => 'WFO', 'wfh' => 'WFH', 'hybrid' => 'Hybrid'];
        $modeLabel = $modeMap[strtolower((string) ($schedule?->mode ?? 'wfo'))] ?? 'WFO';

        $penempatan = [
            'id' => $activePlacement->id,
            'perusahaan' => $company?->nama ?? '-',
            'bidang_usaha' => $company?->bidang_usaha ?? '-',
            'alamat' => $company?->alamat ?? '-',
            'no_telp' => $company?->no_telp ?? '-',
            'email_perusahaan' => $company?->email ?? '-',
            'mode' => $modeLabel,
            'jamMasuk' => $firstDay?->start_time ? substr((string) $firstDay->start_time, 0, 5) : '08:00',
            'jamPulang' => $firstDay?->end_time ? substr((string) $firstDay->end_time, 0, 5) : '17:00',
            'toleransiMenit' => (int) ($schedule?->grace_minutes ?? 15),
            'hariKerja' => implode(', ', $workdayNames),
            'hariKerjaList' => $workdayNames,
            'lat' => $company?->latitude !== null ? (float) $company->latitude : null,
            'lng' => $company?->longitude !== null ? (float) $company->longitude : null,
            'radiusM' => (int) ($company?->radius_absensi ?? 100),
            'mulai' => $activePlacement->start_date?->format('Y-m-d'),
            'selesai' => $activePlacement->end_date?->format('Y-m-d'),
            'tahunAjaran' => $activePlacement->pklPeriod?->name ?? '2026/2027',
            'guru' => $activePlacement->teacher?->user?->name ?? '-',
            'mentor' => $activePlacement->mentor?->user?->name ?? 'Belum ditugaskan',
        ];

        return response()->json([
            'data' => [
                'placement_id' => $activePlacement->id,
                'penempatan' => $penempatan,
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
