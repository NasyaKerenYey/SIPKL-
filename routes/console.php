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

Artisan::command('sipkl:prune-expired-archives {--days=730} {--dry-run}', function () {
    $days = max(1, (int) $this->option('days'));
    $dryRun = (bool) $this->option('dry-run');
    $cutoffDate = Carbon::now('Asia/Jakarta')->subDays($days)->toDateString();

    $expiredPeriods = \App\Models\PklPeriod::where('status', 'completed')
        ->whereDate('end_date', '<=', $cutoffDate)
        ->get();

    if ($expiredPeriods->isEmpty()) {
        $this->info("Tidak ada arsip periode PKL yang melewati batas retensi {$days} hari (sebelum {$cutoffDate}).");
        return;
    }

    $deletedFiles = 0;
    $deletedPlacements = 0;
    $deletedUsers = 0;

    foreach ($expiredPeriods as $period) {
        $placements = Placement::where('pkl_period_id', $period->id)->get();
        $placementIds = $placements->pluck('id');
        $siswaIds = $placements->pluck('siswa_id')->unique();

        // Hapus file lampiran bukti terkait penempatan periode kadaluarsa
        $attachments = \App\Models\Attachment::where(function ($q) use ($placementIds) {
            $q->where('ownable_type', Placement::class)->whereIn('ownable_id', $placementIds);
        })->get();

        if ($dryRun) {
            $this->line("[DRY-RUN] Periode '{$period->name}' (selesai {$period->end_date?->toDateString()}): {$placements->count()} penempatan & {$attachments->count()} file lampiran siap dibersihkan.");
            continue;
        }

        foreach ($attachments as $att) {
            if ($att->disk && $att->key) {
                \Illuminate\Support\Facades\Storage::disk($att->disk)->delete($att->key);
            }
            $att->delete();
            $deletedFiles++;
        }

        if ($placementIds->isNotEmpty()) {
            \App\Models\PlacementAssignment::whereIn('placement_id', $placementIds)->delete();
            AttendanceDay::whereIn('placement_id', $placementIds)->delete();
            LeaveRequest::whereIn('placement_id', $placementIds)->delete();
            \App\Models\EarlyLeaveRequest::whereIn('placement_id', $placementIds)->delete();
            \App\Models\DailyJournal::whereIn('placement_id', $placementIds)->delete();
            \App\Models\Project::whereIn('placement_id', $placementIds)->delete();
            \App\Models\Assessment::whereIn('placement_id', $placementIds)->delete();
            $deletedPlacements += Placement::whereIn('id', $placementIds)->delete();
        }

        // Hapus akun siswa nonaktif yang tidak lagi memiliki penempatan di periode lain
        foreach ($siswaIds as $siswaId) {
            $hasOtherPlacement = Placement::where('siswa_id', $siswaId)->exists();
            if ($hasOtherPlacement) {
                continue;
            }
            $siswa = \App\Models\Siswa::with('user')->find($siswaId);
            if ($siswa && $siswa->user && $siswa->user->role === 'siswa' && !$siswa->user->is_active) {
                $user = $siswa->user;
                $user->tokens()->delete();
                $siswa->delete();
                $user->delete();
                $deletedUsers++;
            }
        }
    }

    if (!$dryRun) {
        AuditLogger::record(
            null,
            'archive.auto_pruned',
            "Auto-prune arsip > {$days} hari membersihkan {$deletedPlacements} penempatan, {$deletedFiles} file lampiran, dan {$deletedUsers} akun siswa kadaluarsa.",
            null,
            $cutoffDate,
            [
                'cutoff_date' => $cutoffDate,
                'deleted_placements' => $deletedPlacements,
                'deleted_files' => $deletedFiles,
                'deleted_users' => $deletedUsers,
            ]
        );
        $this->info("Selesai membersihkan arsip kadaluarsa: {$deletedPlacements} penempatan, {$deletedFiles} file, {$deletedUsers} akun siswa dihapus.");
    }
})->purpose('Menghapus otomatis arsip PKL dan akun siswa nonaktif yang telah melewati masa retensi 2 tahun (730 hari)');

Schedule::command('sipkl:prune-expired-archives')
    ->timezone('Asia/Jakarta')
    ->dailyAt('02:00')
    ->withoutOverlapping();