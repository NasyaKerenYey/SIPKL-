<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable([
    'name',
    'email',
    'password',
    'role',
    'avatar_path',
    'is_active',
    'must_change_password',
    'password_changed_at',
    'activation_code_hash',
    'activation_expires_at',
    'activated_at',
    'activation_token',
    'activation_token_expires_at',
    'activation_token_used_at',
    'activation_metadata',
])]
#[Hidden(['password', 'remember_token', 'activation_code_hash', 'activation_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'must_change_password' => 'boolean',
            'password_changed_at' => 'datetime',
            'activation_expires_at' => 'datetime',
            'activated_at' => 'datetime',
            'activation_token_expires_at' => 'datetime',
            'activation_token_used_at' => 'datetime',
            'activation_metadata' => 'array',
        ];
    }

    public function getAvatarUrlAttribute(): ?string
    {
        if (! $this->avatar_path) {
            return null;
        }
        if (
            str_starts_with($this->avatar_path, 'http://') ||
            str_starts_with($this->avatar_path, 'https://') ||
            str_starts_with($this->avatar_path, '/')
        ) {
            return $this->avatar_path;
        }

        return '/storage/' . ltrim($this->avatar_path, '/');
    }

    public function isPendingActivation(): bool
    {
        if ($this->activation_token !== null && $this->activation_token_used_at === null) {
            return true;
        }

        return in_array($this->role, ['siswa', 'perusahaan'], true)
            && $this->activated_at === null
            && $this->activation_code_hash !== null;
    }

    public function isActivated(): bool
    {
        return ! is_null($this->activation_token_used_at) || ! is_null($this->activated_at);
    }

    public function siswa(): HasOne { return $this->hasOne(Siswa::class); }
    public function guru(): HasOne { return $this->hasOne(Guru::class); }
    public function perusahaan(): HasOne { return $this->hasOne(Perusahaan::class); }
    public function admin(): HasOne { return $this->hasOne(Admin::class); }

    public function mentor(): HasOne
    {
        return $this->hasOne(Mentor::class);
    }
}
