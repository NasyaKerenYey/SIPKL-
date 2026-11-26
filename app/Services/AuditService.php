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
        $correlationId = \Illuminate\Support\Facades\Request::attributes->get('correlation_id')
            ?? \Illuminate\Support\Facades\Request::header('X-Request-ID')
            ?? \Illuminate\Support\Facades\Request::header('X-Correlation-ID')
            ?? (string) \Illuminate\Support\Str::uuid();

        return AuditLog::create([
            'actor_id' => $actorId,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'reason' => $reason,
            'request_id' => $correlationId,
            'before' => $before ? json_encode($before) : null,
            'after' => $after ? json_encode($after) : null,
        ]);
    }
}
