<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['nama', 'bidang_usaha', 'alamat', 'no_telp', 'email', 'website', 'latitude', 'longitude', 'radius_absensi', 'is_active'])]
class Perusahaan extends Model
{
    public function mentors(): HasMany
    {
        return $this->hasMany(Mentor::class);
    }

    public function workSchedules(): HasMany
    {
        return $this->hasMany(CompanyWorkSchedule::class);
    }
}
