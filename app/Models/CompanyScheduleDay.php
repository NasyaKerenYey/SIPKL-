<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['perusahaan_id', 'day_of_week', 'is_workday', 'start_time', 'end_time', 'break_start', 'break_end'])]
class CompanyScheduleDay extends Model
{
    protected $casts = [
        'start_time' => 'datetime:H:i',
        'end_time' => 'datetime:H:i',
        'break_start' => 'datetime:H:i',
        'break_end' => 'datetime:H:i',
    ];

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(CompanyWorkSchedule::class);
    }
}
