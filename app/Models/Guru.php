<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable('user_id', 'nip', 'nuptk', 'sekolah_id', 'no_telp', 'alamat', 'bidang_keahlian')]
class Guru extends Model
{
    public function guru(): BelongsTo
    {
        return $this->belongsTo(Guru::class);
    }
}
