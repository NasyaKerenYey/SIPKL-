<?php

namespace App\Policies;

use App\Models\Mentor;
use App\Models\User;

class MentorPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === 'admin';
    }

    public function view(User $user, Mentor $mentor): bool
    {
        return $user->role === 'admin' || $user->id === $mentor->user_id;
    }

    public function create(User $user): bool
    {
        return $user->role === 'admin';
    }

    public function update(User $user, Mentor $mentor): bool
    {
        return $user->role === 'admin' || ($user->id === $mentor->user_id && $user->role === 'mentor');
    }

    public function delete(User $user, Mentor $mentor): bool
    {
        return $user->role === 'admin';
    }

    public function restore(User $user, Mentor $mentor): bool
    {
        return $user->role === 'admin';
    }

    public function forceDelete(User $user, Mentor $mentor): bool
    {
        return $user->role === 'admin';
    }
}
