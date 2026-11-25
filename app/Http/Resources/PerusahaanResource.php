<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PerusahaanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nama' => $this->nama,
            'bidang_usaha' => $this->bidang_usaha,
            'alamat' => $this->alamat,
            'no_telp' => $this->no_telp,
            'email' => $this->email,
            'website' => $this->website,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'radius_absensi' => $this->radius_absensi,
            'is_active' => $this->is_active,
            'schedules' => CompanyWorkScheduleResource::collection($this->whenLoaded('workSchedules')),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
