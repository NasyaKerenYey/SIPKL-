<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $profile = match ($this->role) {
            'siswa' => $this->whenLoaded('siswa', fn () => $this->siswa ? new SiswaResource($this->siswa) : null),
            'guru' => $this->whenLoaded('guru', fn () => $this->guru ? new GuruResource($this->guru) : null),
            'mentor' => $this->whenLoaded('mentor', fn () => $this->mentor ? new MentorResource($this->mentor) : null),
            'admin' => $this->whenLoaded('admin', fn () => $this->admin ? new AdminResource($this->admin) : null),
            default => null,
        };

        $isActivated = $this->role === 'siswa'
            ? ($this->activated_at !== null || $this->activation_code_hash === null)
            : true;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'avatar' => $this->avatar_url,
            'avatar_url' => $this->avatar_url,
            'is_active' => (bool) $this->is_active,
            'is_activated' => $isActivated,
            'activated_at' => $this->activated_at?->toIso8601String(),
            'activation_expires_at' => $this->activation_expires_at?->toIso8601String(),
            'must_change_password' => (bool) $this->must_change_password,
            'created_at' => $this->created_at?->toIso8601String(),
            'profile' => $profile,
        ];
    }
}
