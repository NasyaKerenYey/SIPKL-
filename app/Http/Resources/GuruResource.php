<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GuruResource extends JsonResource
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
            'nip' => $this->nip,
            'nuptk' => $this->nuptk,
            'sekolah_id' => $this->sekolah_id,
            'no_telp' => $this->no_telp,
            'alamat' => $this->alamat,
            'bidang_keahlian' => $this->bidang_keahlian,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
