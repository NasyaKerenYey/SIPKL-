<?php

namespace App\Services;

use App\Models\AttendanceDay;
use App\Models\CompanyHoliday;
use App\Models\CompanyScheduleDay;
use App\Models\CompanyWorkSchedule;
use App\Models\Perusahaan;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ScheduleService
{
    public function resolveEffectiveSchedule(int $perusahaanId, Carbon|string $localDate): ?CompanyWorkSchedule
    {
        $dateString = $localDate instanceof Carbon ? $localDate->format('Y-m-d') : $localDate;

        return CompanyWorkSchedule::where('perusahaan_id', $perusahaanId)
            ->whereDate('effective_from', '<=', $dateString)
            ->where(function ($q) use ($dateString) {
                $q->whereNull('effective_to')
                    ->orWhereDate('effective_to', '>=', $dateString);
            })
            ->with(['scheduleDays', 'holidays'])
            ->orderByDesc('active_revision')
            ->orderByDesc('effective_from')
            ->first();
    }

    public function hasOverlappingSchedule(
        int $perusahaanId,
        string $effectiveFrom,
        ?string $effectiveTo,
        ?int $excludeScheduleId = null
    ): bool {
        $end = $effectiveTo ?? '9999-12-31';

        return CompanyWorkSchedule::where('perusahaan_id', $perusahaanId)
            ->when($excludeScheduleId, fn ($q) => $q->where('id', '!=', $excludeScheduleId))
            ->whereDate('effective_from', '<=', $end)
            ->where(function ($q) use ($effectiveFrom) {
                $q->whereNull('effective_to')
                    ->orWhereDate('effective_to', '>=', $effectiveFrom);
            })
            ->exists();
    }

    public function createSchedule(Perusahaan $company, array $data): CompanyWorkSchedule
    {
        $effectiveFrom = Carbon::parse($data['effective_from'])->format('Y-m-d');
        $effectiveTo = !empty($data['effective_to']) ? Carbon::parse($data['effective_to'])->format('Y-m-d') : null;

        if ($this->hasOverlappingSchedule($company->id, $effectiveFrom, $effectiveTo)) {
            throw ValidationException::withMessages([
                'effective_from' => ['Schedule effective date range overlaps with an existing schedule.'],
            ]);
        }

        return DB::transaction(function () use ($company, $data, $effectiveFrom, $effectiveTo) {
            $nextRevision = (CompanyWorkSchedule::where('perusahaan_id', $company->id)->max('active_revision') ?? 0) + 1;

            $schedule = CompanyWorkSchedule::create([
                'perusahaan_id' => $company->id,
                'effective_from' => $effectiveFrom,
                'effective_to' => $effectiveTo,
                'mode' => $data['mode'],
                'timezone' => $data['timezone'],
                'grace_minutes' => $data['grace_minutes'] ?? 15,
                'radius' => $data['radius'] ?? $company->radius_absensi,
                'active_revision' => $nextRevision,
            ]);

            $this->syncScheduleDays($schedule, $data['days']);

            return $schedule->load(['scheduleDays', 'holidays']);
        });
    }

    public function updateSchedule(CompanyWorkSchedule $schedule, array $data): CompanyWorkSchedule
    {
        $effectiveFrom = array_key_exists('effective_from', $data)
            ? Carbon::parse($data['effective_from'])->format('Y-m-d')
            : $schedule->effective_from->format('Y-m-d');

        $effectiveTo = array_key_exists('effective_to', $data)
            ? (!empty($data['effective_to']) ? Carbon::parse($data['effective_to'])->format('Y-m-d') : null)
            : $schedule->effective_to?->format('Y-m-d');

        if ($effectiveTo && $effectiveTo < $effectiveFrom) {
            throw ValidationException::withMessages([
                'effective_to' => ['The effective_to date must be on or after effective_from.'],
            ]);
        }

        if ($this->hasOverlappingSchedule($schedule->perusahaan_id, $effectiveFrom, $effectiveTo, $schedule->id)) {
            throw ValidationException::withMessages([
                'effective_from' => ['Schedule effective date range overlaps with another schedule.'],
            ]);
        }

        $hasAttendanceInRange = $this->scheduleHasAttendance($schedule);
        $isChangingHistoricalRules = isset($data['mode'])
            || isset($data['timezone'])
            || isset($data['grace_minutes'])
            || isset($data['radius'])
            || isset($data['days'])
            || (array_key_exists('effective_from', $data) && $effectiveFrom !== $schedule->effective_from->format('Y-m-d'));

        if ($hasAttendanceInRange && $isChangingHistoricalRules) {
            abort(409, 'Aturan jadwal yang sudah memiliki riwayat presensi tidak dapat diubah. Tutup tanggal berlaku jadwal ini dan buat revisi jadwal baru.');
        }

        if ($hasAttendanceInRange && $effectiveTo) {
            $latestAttendanceDate = $this->latestAttendanceDateInSchedule($schedule);
            if ($latestAttendanceDate && $effectiveTo < $latestAttendanceDate) {
                abort(409, 'Tanggal berakhir jadwal tidak boleh lebih awal dari tanggal presensi yang sudah tercatat.');
            }
        }

        return DB::transaction(function () use ($schedule, $data, $effectiveFrom, $effectiveTo) {
            $schedule->update([
                'effective_from' => $effectiveFrom,
                'effective_to' => $effectiveTo,
                'mode' => $data['mode'] ?? $schedule->mode,
                'timezone' => $data['timezone'] ?? $schedule->timezone,
                'grace_minutes' => $data['grace_minutes'] ?? $schedule->grace_minutes,
                'radius' => array_key_exists('radius', $data) ? $data['radius'] : $schedule->radius,
                'active_revision' => $schedule->active_revision + 1,
            ]);

            if (isset($data['days'])) {
                $schedule->scheduleDays()->delete();
                $this->syncScheduleDays($schedule, $data['days']);
            }

            return $schedule->fresh(['scheduleDays', 'holidays']);
        });
    }

    public function createHoliday(Perusahaan $company, array $data): CompanyHoliday
    {
        $dateString = Carbon::parse($data['date'])->format('Y-m-d');

        $schedule = !empty($data['perusahaan_schedule_id'])
            ? CompanyWorkSchedule::where('id', $data['perusahaan_schedule_id'])
                ->where('perusahaan_id', $company->id)
                ->first()
            : $this->resolveEffectiveSchedule($company->id, $dateString);

        if (!$schedule) {
            throw ValidationException::withMessages([
                'date' => ['No effective work schedule covers the selected holiday date.'],
            ]);
        }

        $exists = CompanyHoliday::where('perusahaan_schedule_id', $schedule->id)
            ->whereDate('date', $dateString)
            ->exists();

        if ($exists) {
            abort(409, 'Hari libur untuk tanggal tersebut sudah terdaftar.');
        }

        $hasAttendance = AttendanceDay::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $company->id))
            ->whereDate('local_date', $dateString)
            ->exists();

        if ($hasAttendance) {
            abort(409, 'Tidak dapat menambahkan hari libur pada tanggal yang sudah memiliki data presensi.');
        }

        return CompanyHoliday::create([
            'perusahaan_schedule_id' => $schedule->id,
            'date' => $dateString,
            'label' => $data['label'],
            'is_full_day' => $data['is_full_day'] ?? true,
            'start_time' => ($data['is_full_day'] ?? true) ? null : ($data['start_time'] ?? null),
            'end_time' => ($data['is_full_day'] ?? true) ? null : ($data['end_time'] ?? null),
        ]);
    }

    public function deleteHoliday(CompanyHoliday $holiday): void
    {
        $holiday->loadMissing('schedule');
        $companyId = $holiday->schedule->perusahaan_id;
        $dateString = $holiday->date->format('Y-m-d');

        $hasAttendance = AttendanceDay::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $companyId))
            ->whereDate('local_date', $dateString)
            ->exists();

        if ($hasAttendance) {
            abort(409, 'Tidak dapat menghapus hari libur pada tanggal yang sudah memiliki data presensi.');
        }

        $holiday->delete();
    }

    private function syncScheduleDays(CompanyWorkSchedule $schedule, array $days): void
    {
        foreach ($days as $day) {
            $isWorkday = (bool) ($day['is_workday'] ?? true);

            CompanyScheduleDay::create([
                'perusahaan_schedule_id' => $schedule->id,
                'day_of_week' => (int) $day['day_of_week'],
                'is_workday' => $isWorkday,
                'start_time' => $isWorkday ? ($day['start_time'] ?? null) : null,
                'end_time' => $isWorkday ? ($day['end_time'] ?? null) : null,
                'break_start' => $isWorkday ? ($day['break_start'] ?? null) : null,
                'break_end' => $isWorkday ? ($day['break_end'] ?? null) : null,
            ]);
        }
    }

    private function scheduleHasAttendance(CompanyWorkSchedule $schedule): bool
    {
        $from = $schedule->effective_from->format('Y-m-d');
        $to = $schedule->effective_to?->format('Y-m-d');

        return AttendanceDay::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $schedule->perusahaan_id))
            ->whereDate('local_date', '>=', $from)
            ->when($to, fn ($q) => $q->whereDate('local_date', '<=', $to))
            ->exists();
    }

    private function latestAttendanceDateInSchedule(CompanyWorkSchedule $schedule): ?string
    {
        $from = $schedule->effective_from->format('Y-m-d');
        $to = $schedule->effective_to?->format('Y-m-d');

        $latest = AttendanceDay::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $schedule->perusahaan_id))
            ->whereDate('local_date', '>=', $from)
            ->when($to, fn ($q) => $q->whereDate('local_date', '<=', $to))
            ->orderByDesc('local_date')
            ->first();

        return $latest?->local_date?->format('Y-m-d');
    }
}
