<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class AuditLogger
{
    public static function record(
        ?User $actor,
        string $action,
        string $summary,
        ?Model $target = null,
        ?string $targetLabel = null,
        array $metadata = [],
        ?Request $request = null
    ): AuditLog {
        $req = $request ?? request();

        return AuditLog::create([
            'actor_id' => $actor?->id,
            'actor_name' => $actor?->name ?? 'Sistem',
            'actor_role' => $actor?->role ?? 'system',
            'action' => $action,
            'target_type' => $target ? class_basename($target) : null,
            'target_id' => $target?->getKey(),
            'target_label' => $targetLabel,
            'summary' => $summary,
            'metadata' => empty($metadata) ? null : $metadata,
            'ip_address' => $req?->ip(),
        ]);
    }
}
