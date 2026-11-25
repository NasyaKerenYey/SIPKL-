<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable(['placement_id', 'local_date', 'category', 'reason', 'evidence_id', 'status', 'decision_at', 'decision_by', 'decision_reason'])]
class LeaveRequest extends Model
{
    protected $casts = [
        'local_date' => 'date',
        'decision_at' => 'datetime',
    ];

    public function placement()
    {
        return $this->belongsTo(Placement::class);
    }

    public function evidence()
    {
        return $this->belongsTo(Attachment::class, 'evidence_id');
    }

    public function decisionBy()
    {
        return $this->belongsTo(User::class, 'decision_by');
    }
}
