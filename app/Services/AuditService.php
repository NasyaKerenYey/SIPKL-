<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Request as RequestFacade;

class AuditService
{
    public static function log(
        int $actorId,
        string $action,
        string $entityType,
        int $entityId,
        ?string $reason = null,
        ?array $before = null,
        ?array $after = null,
        ?Request $request = null
    ): AuditLog {
        $correlationId = null;

        if ($request) {
            $correlationId = $request->attributes->get('correlation_id')
                ?? $request->header('X-Request-ID')
                ?? $request->header('X-Correlation-ID');
        }

        if (!$correlationId) {
            $correlationId = RequestFacade::attributes->get('correlation_id')
                ?? RequestFacade::header('X-Request-ID')
                ?? RequestFacade::header('X-Correlation-ID')
                ?? (string) \Illuminate\Support\Str::uuid();
        }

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
