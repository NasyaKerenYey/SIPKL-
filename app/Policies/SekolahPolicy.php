<?php

namespace App\Policies;

use App\Models\Sekolah;
use App\Models\User;

class SekolahPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === 'admin' || $user->role === 'guru' || $user->role === 'siswa';
    }

    public function view(User $user, Sekolah $sekolah): bool
    {
        return $user->role === 'admin' || $sekolah->siswa()->where('user_id', $user->id)->exists() || $sekolah->guru()->where('user_id', $user->id)->exists();
    }

    public function create(User $user): bool
    {
        return $user->role === 'admin';
    }

    public function update(User $user, Sekolah $sekolah): bool
    {
        return $user->role === 'admin';
    }

    public function delete(User $user, Sekolah $sekolah): bool
    {
        return $user->role === 'admin';
    }

    public function restore(User $user, Sekolah $sekolah): bool
    {
        return $user->role === 'admin';
    }

    public function forceDelete(User $user, Sekolah $sekolah): bool
    {
        return $user->role === 'admin';
    }
}
