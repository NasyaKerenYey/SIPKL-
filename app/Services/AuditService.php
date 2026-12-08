<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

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
        $req = $request ?? app('request');
        $correlationId = $req?->attributes?->get('correlation_id')
            ?? $req?->header('X-Request-ID')
            ?? $req?->header('X-Correlation-ID')
            ?? (string) Str::uuid();

        $actor = User::find($actorId);

        return AuditLog::create([
            'actor_id' => $actorId,
            'actor_name' => $actor?->name ?? 'Sistem',
            'actor_role' => $actor?->role ?? 'system',
            'action' => $action,
            'target_type' => class_basename($entityType),
            'target_id' => $entityId,
            'summary' => $reason ?: $action,
            'ip_address' => $req?->ip(),
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'reason' => $reason,
            'request_id' => $correlationId,
            'before' => $before,
            'after' => $after,
        ]);
    }
}
