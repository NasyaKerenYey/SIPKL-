<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CompanyWorkScheduleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'perusahaan_id' => $this->perusahaan_id,
            'effective_from' => $this->effective_from?->format('Y-m-d'),
            'effective_to' => $this->effective_to?->format('Y-m-d'),
            'mode' => $this->mode,
            'timezone' => $this->timezone,
            'grace_minutes' => $this->grace_minutes,
            'radius' => $this->radius,
            'active_revision' => $this->active_revision,
            'days' => CompanyScheduleDayResource::collection($this->whenLoaded('scheduleDays')),
            'holidays' => CompanyHolidayResource::collection($this->whenLoaded('holidays')),
            'perusahaan' => new PerusahaanResource($this->whenLoaded('perusahaan')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
