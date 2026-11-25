<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['placement_id', 'local_date', 'check_in_at', 'check_in_lat', 'check_in_lng', 'check_in_distance', 'check_in_status', 'check_out_at', 'check_out_lat', 'check_out_lng', 'check_out_distance', 'checkout_status', 'daily_status', 'review_status', 'mentor_note', 'evidence_id'])]
class AttendanceDay extends Model
{
    protected $casts = [
        'local_date' => 'date',
        'check_in_at' => 'datetime',
        'check_out_at' => 'datetime',
        'check_in_lat' => 'decimal:7',
        'check_in_lng' => 'decimal:7',
        'check_in_distance' => 'integer',
        'check_out_lat' => 'decimal:7',
        'check_out_lng' => 'decimal:7',
        'check_out_distance' => 'integer',
        'reviewed_at' => 'datetime',
        'corrected_at' => 'datetime',
    ];

    public function placement(): BelongsTo
    {
        return $this->belongsTo(Placement::class);
    }

    public function leaveRequests(): HasMany
    {
        return $this->hasMany(LeaveRequest::class);
    }

    public function earlyLeaveRequests(): HasMany
    {
        return $this->hasMany(EarlyLeaveRequest::class);
    }

    public function evidence(): BelongsTo
    {
        return $this->belongsTo(Attachment::class, 'evidence_id');
    }
}
