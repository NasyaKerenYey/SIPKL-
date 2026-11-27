<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PlacementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'siswa_id' => $this->siswa_id,
            'pkl_period_id' => $this->pkl_period_id,
            'perusahaan_id' => $this->perusahaan_id,
            'teacher_id' => $this->teacher_id,
            'mentor_id' => $this->mentor_id,
            'start_date' => $this->start_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'status' => $this->status,
            'reason' => $this->reason,
            'created_at' => $this->created_at?->toIso8601String(),
            'siswa' => $this->whenLoaded('siswa', fn () => new SiswaResource($this->siswa)),
            'pkl_period' => $this->whenLoaded('pklPeriod', fn () => new PklPeriodResource($this->pklPeriod)),
            'perusahaan' => $this->whenLoaded('perusahaan', fn () => new PerusahaanResource($this->perusahaan)),
            'teacher' => $this->whenLoaded('teacher', fn () => new GuruResource($this->teacher)),
            'mentor' => $this->whenLoaded('mentor', fn () => new MentorResource($this->mentor)),
            'attendance_summary' => $this->whenLoaded('attendanceDays', function () {
                return [
                    'hadir' => $this->attendanceDays->where('daily_status', 'present')->count(),
                    'izin' => $this->attendanceDays->where('daily_status', 'leave')->count(),
                    'sakit' => $this->attendanceDays->where('daily_status', 'sick')->count(),
                    'alpha' => $this->attendanceDays->where('daily_status', 'absent')->count(),
                    'total' => $this->attendanceDays->count(),
                ];
            }),
            'pending_journals_count' => $this->whenLoaded('journals', fn () => $this->journals->where('status', 'pending')->count()),
            'total_journals_count' => $this->whenLoaded('journals', fn () => $this->journals->count()),
        ];
    }
}
