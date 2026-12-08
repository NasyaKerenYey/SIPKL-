<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'user_id',
    'nama',
    'pic_nama',
    'pic_jabatan',
    'bidang_usaha',
    'alamat',
    'no_telp',
    'email',
    'website',
    'nomor_surat_balasan',
    'latitude',
    'longitude',
    'radius_absensi',
    'is_active',
])]
class Perusahaan extends Model
{
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'latitude' => 'float',
            'longitude' => 'float',
            'radius_absensi' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function placements(): HasMany
    {
        return $this->hasMany(Placement::class);
    }

    public function workSchedules(): HasMany
    {
        return $this->hasMany(CompanyWorkSchedule::class);
    }
}