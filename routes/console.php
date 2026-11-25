<?php

use App\Models\AttendanceDay;
use App\Models\LeaveRequest;
use App\Models\Placement;
use App\Services\AuditLogger;
use App\Services\ScheduleService;
use Carbon\Carbon;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('attendance:mark-auto-alpha {--date=}', function (ScheduleService $scheduleService) {
    $targetDate = $this->option('date')
        ? Carbon::parse($this->option('date'), 'Asia/Jakarta')
        : Carbon::now('Asia/Jakarta');

    $dateString = $targetDate->toDateString();
    $dayOfWeek = $targetDate->dayOfWeek;

    $placements = Placement::with(['pklPeriod', 'siswa.user'])
        ->where('status', 'active')
        ->whereDate('start_date', '<=', $dateString)
        ->where(function ($q) use ($dateString) {
            $q->whereNull('end_date')->orWhereDate('end_date', '>=', $dateString);
        })
        ->whereHas('pklPeriod', function ($q) use ($dateString) {
            $q->where('status', 'active')
                ->whereDate('start_date', '<=', $dateString)
                ->whereDate('end_date', '>=', $dateString);
        })
        ->get();

    $markedCount = 0;

    foreach ($placements as $placement) {
        $alreadyRecorded = AttendanceDay::where('placement_id', $placement->id)
            ->whereDate('local_date', $dateString)
            ->exists();

        if ($alreadyRecorded) {
            continue;
        }

        $schedule = $scheduleService->resolveEffectiveSchedule($placement->perusahaan_id, $dateString);
        if (!$schedule) {
            continue;
        }

        $isFullDayHoliday = $schedule->holidays
            ->where('is_full_day', true)
            ->contains(fn ($h) => $h->date->toDateString() === $dateString);

        if ($isFullDayHoliday) {
            continue;
        }

        $dayRule = $schedule->scheduleDays->firstWhere('day_of_week', $dayOfWeek);
        if (!$dayRule || !$dayRule->is_workday) {
            continue;
        }

        $hasApprovedLeave = LeaveRequest::where('placement_id', $placement->id)
            ->whereDate('local_date', $dateString)
            ->where('status', 'approved')
            ->exists();

        if ($hasApprovedLeave) {
            AttendanceDay::create([
                'placement_id' => $placement->id,
                'local_date' => $dateString,
                'daily_status' => 'leave',
                'review_status' => 'validated',
                'mentor_note' => 'Izin disetujui.',
            ]);
            continue;
        }

        AttendanceDay::create([
            'placement_id' => $placement->id,
            'local_date' => $dateString,
            'daily_status' => 'absent',
            'review_status' => 'pending',
            'mentor_note' => 'Otomatis ditandai Alpa oleh sistem pada 23:59 WIB.',
        ]);

        $markedCount++;
    }

    if ($markedCount > 0) {
        AuditLogger::record(
            null,
            'attendance.auto_alpha',
            "Scheduler 23:59 menandai {$markedCount} siswa tanpa presensi/izin sebagai Alpa pada {$dateString}.",
            null,
            $dateString,
            ['marked_count' => $markedCount, 'date' => $dateString]
        );
    }

    $this->info("Selesai memproses Auto-Alpha tanggal {$dateString}: {$markedCount} siswa ditandai Alpa.");
})->purpose('Menandai siswa PKL aktif tanpa presensi/izin/libur sebagai Alpa pada akhir hari');

Schedule::command('attendance:mark-auto-alpha')
    ->timezone('Asia/Jakarta')
    ->dailyAt('23:59')
    ->withoutOverlapping();
