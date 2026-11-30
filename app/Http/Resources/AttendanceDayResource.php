<?php

namespace App\Http\Resources;

use App\Models\Attachment;
use App\Models\AttendanceDay;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\DB;

class AttendanceDayResource extends JsonResource
{
    private static array $scheduleCache = [];

    public function toArray(Request $request): array
    {
        $photoUrl = $this->evidence_id ? "/api/files/{$this->evidence_id}" : null;

        $checkoutAttachment = null;
        if ($this->check_out_at) {
            $checkoutAttachment = Attachment::where("ownable_type", AttendanceDay::class)
                ->where("ownable_id", $this->id)
                ->when($this->evidence_id, fn ($q) => $q->where("id", "!=", $this->evidence_id))
                ->orderByDesc("id")
                ->first();
        }
        $checkoutPhotoUrl = $checkoutAttachment ? "/api/files/{$checkoutAttachment->id}" : null;

        $localDateStr = $this->local_date->format('Y-m-d');
        $perusahaanId = $this->placement?->perusahaan_id;
        $cacheKey = "{$perusahaanId}|{$localDateStr}";

        if ($perusahaanId && !array_key_exists($cacheKey, self::$scheduleCache)) {
            $schedule = DB::table('company_work_schedules')
                ->where('perusahaan_id', $perusahaanId)
                ->where('effective_from', '<=', $localDateStr)
                ->where(function ($q) use ($localDateStr) {
                    $q->whereNull('effective_to')
                        ->orWhere('effective_to', '>=', $localDateStr);
                })
                ->first();

            $tz = $schedule?->timezone ?? 'Asia/Jakarta';
            $dayOfWeek = Carbon::parse($localDateStr, $tz)->dayOfWeek;
            $scheduleDay = $schedule
                ? DB::table('company_schedule_days')
                    ->where('perusahaan_schedule_id', $schedule->id)
                    ->where('day_of_week', $dayOfWeek)
                    ->first()
                : null;

            self::$scheduleCache[$cacheKey] = [
                'tz' => $tz,
                'start_time' => $scheduleDay?->start_time,
                'end_time' => $scheduleDay?->end_time,
            ];
        }

        $sched = self::$scheduleCache[$cacheKey] ?? [
            'tz' => 'Asia/Jakarta',
            'start_time' => null,
            'end_time' => null,
        ];

        $lateMinutes = 0;
        if ($this->check_in_at && $this->check_in_status === 'late' && $sched['start_time']) {
            $tz = $sched['tz'];
            $scheduledStart = Carbon::parse("{$localDateStr} {$sched['start_time']}", $tz);
            $checkInLocal = $this->check_in_at->copy()->setTimezone($tz);
            $lateMinutes = max(0, (int) $scheduledStart->diffInMinutes($checkInLocal, false));
        }

        $checkoutLateMinutes = 0;
        if ($this->check_out_at && $this->checkout_status === 'late_attend' && $sched['end_time']) {
            $tz = $sched['tz'];
            $scheduledEnd = Carbon::parse("{$localDateStr} {$sched['end_time']}", $tz);
            $checkOutLocal = $this->check_out_at->copy()->setTimezone($tz);
            $checkoutLateMinutes = max(0, (int) $scheduledEnd->diffInMinutes($checkOutLocal, false));
        }

        return [
            'id' => $this->id,
            'placement_id' => $this->placement_id,
            'local_date' => $localDateStr,
            'check_in_at' => $this->check_in_at?->toIso8601String(),
            'check_out_at' => $this->check_out_at?->toIso8601String(),
            'check_in' => $this->check_in_at ? [
                'timestamp' => $this->check_in_at->toIso8601String(),
                'latitude' => $this->check_in_lat,
                'longitude' => $this->check_in_lng,
                'distance_meters' => $this->check_in_distance,
                'status' => $this->check_in_status,
                'late_minutes' => $lateMinutes,
            ] : null,
            'check_out' => $this->check_out_at ? [
                'timestamp' => $this->check_out_at->toIso8601String(),
                'latitude' => $this->check_out_lat,
                'longitude' => $this->check_out_lng,
                'distance_meters' => $this->check_out_distance,
                'status' => $this->checkout_status,
                'late_minutes' => $checkoutLateMinutes,
            ] : null,
            'checkout_status' => $this->checkout_status,
            'is_late' => $this->check_in_status === 'late',
            'is_checkout_late' => $this->checkout_status === 'late_attend',
            'late_minutes' => $lateMinutes,
            'checkout_late_minutes' => $checkoutLateMinutes,
            'daily_status' => $this->daily_status,
            'review_status' => $this->review_status,
            'mentor_note' => $this->mentor_note,
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'corrected_at' => $this->corrected_at?->toIso8601String(),
            'evidence_id' => $this->evidence_id,
            'photo_url' => $photoUrl,
            'evidence_url' => $photoUrl,
            'checkout_evidence_id' => $checkoutAttachment?->id,
            'checkout_photo_url' => $checkoutPhotoUrl,
            'created_at' => $this->created_at->toIso8601String(),
            'updated_at' => $this->updated_at->toIso8601String(),
        ];
    }
}