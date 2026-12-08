<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AuditLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'actor' => new UserResource($this->whenLoaded('actor')),
            'action' => $this->action,
            'entity_type' => $this->entity_type,
            'entity_id' => $this->entity_id,
            'reason' => $this->reason,
            'request_id' => $this->request_id,
            'before' => json_decode($this->before, true),
            'after' => json_decode($this->after, true),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
