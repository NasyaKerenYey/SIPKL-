<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['perusahaan_schedule_id', 'date', 'label', 'is_full_day', 'start_time', 'end_time'])]
class CompanyHoliday extends Model
{
    protected $casts = [
        'date' => 'date',
        'start_time' => 'datetime:H:i',
        'end_time' => 'datetime:H:i',
    ];

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(CompanyWorkSchedule::class, 'perusahaan_schedule_id');
    }
}
