<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'avatar' => $this->whenLoaded('user', fn () => $this->user?->avatar_url),
            'avatar_url' => $this->whenLoaded('user', fn () => $this->user?->avatar_url),
            'sekolah_id' => $this->sekolah_id,
            'jabatan' => $this->jabatan,
            'no_telp' => $this->no_telp,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
