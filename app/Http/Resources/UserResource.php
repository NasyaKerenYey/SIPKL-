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
            'is_activated' => $this->isActivated(),
            'activation_token_expires_at' => $this->activation_token_expires_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'profile' => $this->profileResource(),
        ];
    }

    private function profileResource(): SiswaResource|GuruResource|MentorResource|AdminResource|null
    {
        return match ($this->role) {
            'siswa' => $this->relationLoaded('siswa') && $this->siswa
                ? new SiswaResource($this->siswa)
                : null,
            'guru' => $this->relationLoaded('guru') && $this->guru
                ? new GuruResource($this->guru)
                : null,
            'mentor' => $this->relationLoaded('mentor') && $this->mentor
                ? new MentorResource($this->mentor)
                : null,
            'admin' => $this->relationLoaded('admin') && $this->admin
                ? new AdminResource($this->admin)
                : null,
            default => null,
        };
    }
}
