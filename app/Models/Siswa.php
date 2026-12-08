<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['user_id', 'nis', 'nisn', 'sekolah_id', 'jurusan', 'kelas', 'no_telp', 'alamat', 'foto'])]
class Siswa extends Model
{
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function sekolah(): BelongsTo { return $this->belongsTo(Sekolah::class); }
    public function placements(): HasMany { return $this->hasMany(Placement::class); }
}
