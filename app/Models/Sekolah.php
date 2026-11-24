<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['npsn', 'nama','jenjang', 'alamat', 'is_active'])]
class Sekolah extends Model
{
    public function siswa(): HasMany
    {
        return $this->hasMany(Siswa::class);
    }

    public function guru(): HasMany
    {
        return $this->hasMany(Guru::class);
    }

    public function admin(): HasMany
    {
        return $this->hasMany(Admin::class);
    }
}
