<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MentorResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'nama' => $this->whenLoaded('user', fn () => $this->user?->name),
            'email' => $this->whenLoaded('user', fn () => $this->user?->email),
            'avatar' => $this->whenLoaded('user', fn () => $this->user?->avatar_url),
            'avatar_url' => $this->whenLoaded('user', fn () => $this->user?->avatar_url),
            'perusahaan_id' => $this->perusahaan_id,
            'perusahaan' => $this->whenLoaded('perusahaan', fn () => new PerusahaanResource($this->perusahaan)),
            'nomor_surat_balasan' => $this->nomor_surat_balasan,
            'jabatan' => $this->jabatan,
            'no_telp' => $this->no_telp,
            'foto' => $this->foto,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
