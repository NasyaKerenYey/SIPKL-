<?php

namespace App\Policies;

use App\Models\Admin;
use App\Models\User;

class AdminPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === 'admin';
    }

    public function view(User $user, Admin $admin): bool
    {
        return $user->role === 'admin';
    }

    public function create(User $user): bool
    {
        return $user->role === 'admin';
    }

    public function update(User $user, Admin $admin): bool
    {
        return $user->role === 'admin';
    }

    public function delete(User $user, Admin $admin): bool
    {
        return $user->role === 'admin';
    }

    public function restore(User $user, Admin $admin): bool
    {
        return $user->role === 'admin';
    }

    public function forceDelete(User $user, Admin $admin): bool
    {
        return $user->role === 'admin';
    }
}
