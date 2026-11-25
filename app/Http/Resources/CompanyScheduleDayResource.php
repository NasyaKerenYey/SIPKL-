<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CompanyScheduleDayResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'perusahaan_schedule_id' => $this->perusahaan_schedule_id,
            'day_of_week' => $this->day_of_week,
            'is_workday' => (bool) $this->is_workday,
            'start_time' => $this->start_time ? substr((string) $this->start_time, 0, 5) : null,
            'end_time' => $this->end_time ? substr((string) $this->end_time, 0, 5) : null,
            'break_start' => $this->break_start ? substr((string) $this->break_start, 0, 5) : null,
            'break_end' => $this->break_end ? substr((string) $this->break_end, 0, 5) : null,
        ];
    }
}
