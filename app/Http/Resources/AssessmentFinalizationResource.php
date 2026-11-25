<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AssessmentFinalizationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'assessment_id' => $this->assessment_id,
            'actor_id' => $this->actor_id,
            'actor' => $this->whenLoaded('actor', function () {
                return [
                    'id' => $this->actor->id,
                    'name' => $this->actor->name,
                    'role' => $this->actor->role,
                ];
            }),
            'source' => $this->source,
            'reason' => $this->reason,
            'evidence_id' => $this->evidence_id,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
