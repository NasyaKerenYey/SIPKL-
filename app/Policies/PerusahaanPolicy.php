<?php

namespace App\Policies;

use App\Models\Perusahaan;
use App\Models\User;

class PerusahaanPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === 'admin' || $user->role === 'mentor';
    }

    public function view(User $user, Perusahaan $perusahaan): bool
    {
        return $user->role === 'admin' || $user->role === 'mentor' && $perusahaan->mentors()->where('user_id', $user->id)->exists();
    }

    public function create(User $user): bool
    {
        return $user->role === 'admin';
    }

    public function update(User $user, Perusahaan $perusahaan): bool
    {
        return $user->role === 'admin' || $user->role === 'mentor' && $perusahaan->mentors()->where('user_id', $user->id)->exists();
    }

    public function delete(User $user, Perusahaan $perusahaan): bool
    {
        return $user->role === 'admin';
    }

    public function restore(User $user, Perusahaan $perusahaan): bool
    {
        return $user->role === 'admin';
    }

    public function forceDelete(User $user, Perusahaan $perusahaan): bool
    {
        return $user->role === 'admin';
    }
}
