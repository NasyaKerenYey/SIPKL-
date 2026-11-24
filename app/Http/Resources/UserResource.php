<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'is_active' => $this->is_active,
            'created_at' => $this->created_at?->toIso8601String(),
            'profile' => $this->whenLoaded('siswa', function () {
                return $this->siswa ? new SiswaResource($this->siswa) : null;
            }),
            'profile' => $this->whenLoaded('guru', function () {
                return $this->guru ? new GuruResource($this->guru) : null;
            }),
            'profile' => $this->whenLoaded('mentor', function () {
                return $this->mentor ? new MentorResource($this->mentor) : null;
            }),
            'profile' => $this->whenLoaded('admin', function () {
                return $this->admin ? new AdminResource($this->admin) : null;
            }),
        ];
    }
}
