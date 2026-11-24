<?php

namespace App\Traits;

use App\Models\Admin;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Siswa;

trait HasRoleScopes
{
    public function scopeByRole($query, string $role)
    {
        return $query->where('role', $role);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeInactive($query)
    {
        return $query->where('is_active', false);
    }

    public function scopeAdmin($query)
    {
        return $query->where('role', 'admin');
    }

    public function scopeSiswa($query)
    {
        return $query->where('role', 'siswa');
    }

    public function scopeGuru($query)
    {
        return $query->where('role', 'guru');
    }

    public function scopeMentor($query)
    {
        return $query->where('role', 'mentor');
    }
}
