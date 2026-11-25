<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'start_date', 'end_date', 'status', 'sekolah_id'])]
class PklPeriod extends Model
{
    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    public function sekolah()
    {
        return $this->belongsTo(Sekolah::class);
    }

    public function placements()
    {
        return $this->hasMany(Placement::class);
    }

    public function assessmentSchemes(): HasMany
    {
        return $this->hasMany(AssessmentScheme::class, 'period_id');
    }
}
