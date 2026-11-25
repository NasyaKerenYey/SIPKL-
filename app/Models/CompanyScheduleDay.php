<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['perusahaan_schedule_id', 'day_of_week', 'is_workday', 'start_time', 'end_time', 'break_start', 'break_end'])]
class CompanyScheduleDay extends Model
{
    protected $casts = [
        'day_of_week' => 'integer',
        'is_workday' => 'boolean',
    ];

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(CompanyWorkSchedule::class, 'perusahaan_schedule_id');
    }
}
