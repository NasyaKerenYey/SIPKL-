<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['user_id', 'perusahaan_id', 'nomor_surat_balasan', 'jabatan', 'no_telp', 'foto'])]
class Mentor extends Model
{
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function perusahaan(): BelongsTo { return $this->belongsTo(Perusahaan::class); }
    public function placements(): HasMany { return $this->hasMany(Placement::class); }
}
