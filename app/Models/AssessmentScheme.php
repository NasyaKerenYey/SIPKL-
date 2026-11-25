<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['period_id', 'name', 'version', 'weight_technical', 'weight_attitude', 'weight_academic', 'weight_report', 'max_score'])]
class AssessmentScheme extends Model
{
    protected $casts = [
        'version' => 'integer',
        'weight_technical' => 'integer',
        'weight_attitude' => 'integer',
        'weight_academic' => 'integer',
        'weight_report' => 'integer',
        'max_score' => 'integer',
    ];

    public function period(): BelongsTo
    {
        return $this->belongsTo(PklPeriod::class, 'period_id');
    }

    public function assessments(): HasMany
    {
        return $this->hasMany(Assessment::class, 'scheme_id');
    }
}
