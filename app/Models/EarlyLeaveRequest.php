<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['placement_id', 'date', 'requested_time', 'reason', 'status', 'approved_by', 'approved_at', 'decision_reason'])]
class EarlyLeaveRequest extends Model
{
    protected $casts = [
        'date' => 'date',
        'requested_time' => 'datetime:H:i',
        'approved_at' => 'datetime',
    ];

    public function placement(): BelongsTo
    {
        return $this->belongsTo(Placement::class);
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
