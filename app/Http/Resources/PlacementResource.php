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
            'siswa' => $this->whenLoaded('siswa', fn() => new SiswaResource($this->siswa)),
            'pkl_period' => $this->whenLoaded('pkl_period', fn() => new PklPeriodResource($this->pkl_period)),
            'perusahaan' => $this->whenLoaded('perusahaan', fn() => new PerusahaanResource($this->perusahaan)),
            'teacher' => $this->whenLoaded('teacher', fn() => new GuruResource($this->teacher)),
            'mentor' => $this->whenLoaded('mentor', fn() => new MentorResource($this->mentor)),
        ];
    }
}
