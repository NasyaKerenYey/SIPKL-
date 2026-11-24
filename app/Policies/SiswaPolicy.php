<?php

namespace App\Policies;

use App\Models\Siswa;
use App\Models\User;

class SiswaPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === 'admin' || $user->role === 'guru' || $user->role === 'mentor';
    }

    public function view(User $user, Siswa $siswa): bool
    {
        return $user->role === 'admin' || $user->id === $siswa->user_id;
    }

    public function create(User $user): bool
    {
        return $user->role === 'admin';
    }

    public function update(User $user, Siswa $siswa): bool
    {
        return $user->role === 'admin' || ($user->id === $siswa->user_id && $user->role === 'siswa');
    }

    public function delete(User $user, Siswa $siswa): bool
    {
        return $user->role === 'admin';
    }

    public function restore(User $user, Siswa $siswa): bool
    {
        return $user->role === 'admin';
    }

    public function forceDelete(User $user, Siswa $siswa): bool
    {
        return $user->role === 'admin';
    }
}
