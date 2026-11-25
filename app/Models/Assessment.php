<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['placement_id', 'scheme_id', 'status', 'calculated_total', 'finalized_at', 'finalized_by'])]
class Assessment extends Model
{
    protected $casts = [
        'calculated_total' => 'integer',
        'finalized_at' => 'datetime',
    ];

    public function placement(): BelongsTo
    {
        return $this->belongsTo(Placement::class);
    }

    public function scheme(): BelongsTo
    {
        return $this->belongsTo(AssessmentScheme::class, 'scheme_id');
    }

    public function scores(): HasMany
    {
        return $this->hasMany(AssessmentScore::class);
    }

    public function finalizer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'finalized_by');
    }

    public function finalizations(): HasMany
    {
        return $this->hasMany(AssessmentFinalization::class);
    }
}
