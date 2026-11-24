<?php

namespace App\Policies;

use App\Models\Guru;
use App\Models\User;

class GuruPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === 'admin' || $user->role === 'guru';
    }

    public function view(User $user, Guru $guru): bool
    {
        return $user->role === 'admin' || $user->id === $guru->user_id;
    }

    public function create(User $user): bool
    {
        return $user->role === 'admin';
    }

    public function update(User $user, Guru $guru): bool
    {
        return $user->role === 'admin' || ($user->id === $guru->user_id && $user->role === 'guru');
    }

    public function delete(User $user, Guru $guru): bool
    {
        return $user->role === 'admin';
    }

    public function restore(User $user, Guru $guru): bool
    {
        return $user->role === 'admin';
    }

    public function forceDelete(User $user, Guru $guru): bool
    {
        return $user->role === 'admin';
    }
}
