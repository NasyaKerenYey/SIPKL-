<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Support\Facades\Request;

class AuditService
{
    public static function log(
        int $actorId,
        string $action,
        string $entityType,
        int $entityId,
        ?string $reason = null,
        ?array $before = null,
        ?array $after = null
    ): AuditLog {
        return AuditLog::create([
            'actor_id' => $actorId,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'reason' => $reason,
            'request_id' => Request::header('X-Request-ID') ?? Request::header('X-Correlation-ID'),
            'before' => $before ? json_encode($before) : null,
            'after' => $after ? json_encode($after) : null,
        ]);
    }
}
