<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable(['date', 'status', 'processed_count', 'total_count', 'error_message', 'processed_at'])]
class DailyAbsenceJob extends Model
{
    protected $casts = [
        'processed_at' => 'datetime',
    ];
}
