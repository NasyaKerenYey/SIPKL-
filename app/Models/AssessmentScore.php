<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable(['assessment_id', 'category', 'score', 'evaluator_id', 'evaluator_role', 'comment', 'revision_count', 'submitted_at'])]
class AssessmentScore extends Model
{
    protected $casts = [
        'score' => 'integer',
        'revision_count' => 'integer',
        'submitted_at' => 'datetime',
    ];

    public function assessment()
    {
        return $this->belongsTo(Assessment::class);
    }

    public function evaluator()
    {
        return $this->belongsTo(User::class, 'evaluator_id');
    }
}
