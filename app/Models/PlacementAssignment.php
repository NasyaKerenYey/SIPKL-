<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['placement_id', 'role', 'user_id', 'start_date', 'end_date', 'reason'])]
class PlacementAssignment extends Model
{
    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    public function placement(): BelongsTo
    {
        return $this->belongsTo(Placement::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeActive($query)
    {
        return $query->whereNull('end_date');
    }

    public function scopeForPlacement($query, $placementId)
    {
        return $query->where('placement_id', $placementId);
    }

    public function scopeForRole($query, $role)
    {
        return $query->where('role', $role);
    }
}
