<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'actor_id', 'actor_name', 'actor_role', 'action',
    'target_type', 'target_id', 'target_label', 'summary', 'metadata', 'ip_address',
    'entity_type', 'entity_id', 'reason', 'request_id', 'before', 'after', 'created_at', 'updated_at',
])]
class AuditLog extends Model
{
    protected function casts(): array
    {
        return ['metadata' => 'array', 'before' => 'array', 'after' => 'array'];
    }

    public function actor(): BelongsTo { return $this->belongsTo(User::class, 'actor_id'); }
}
