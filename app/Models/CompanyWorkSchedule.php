<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['perusahaan_id', 'effective_from', 'effective_to', 'mode', 'timezone', 'grace_minutes', 'radius', 'active_revision'])]
class CompanyWorkSchedule extends Model
{
    protected $casts = [
        'effective_from' => 'date',
        'effective_to' => 'date',
        'grace_minutes' => 'integer',
        'radius' => 'integer',
        'active_revision' => 'integer',
    ];

    public function perusahaan(): BelongsTo
    {
        return $this->belongsTo(Perusahaan::class);
    }

    public function scheduleDays(): HasMany
    {
        return $this->hasMany(CompanyScheduleDay::class, 'perusahaan_schedule_id');
    }

    public function holidays(): HasMany
    {
        return $this->hasMany(CompanyHoliday::class, 'perusahaan_schedule_id');
    }
}
