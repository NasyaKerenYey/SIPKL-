<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LeaveRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'placement_id' => $this->placement_id,
            'local_date' => $this->local_date?->format('Y-m-d'),
            'category' => $this->category,
            'reason' => $this->reason,
            'evidence_id' => $this->evidence_id,
            'evidence' => new AttachmentResource($this->whenLoaded('evidence')),
            'status' => $this->status,
            'decision_at' => $this->decision_at?->toIso8601String(),
            'decision_by' => $this->decision_by,
            'decision_by_user' => $this->whenLoaded('decisionBy', function () {
                return $this->decisionBy ? [
                    'id' => $this->decisionBy->id,
                    'name' => $this->decisionBy->name,
                    'role' => $this->decisionBy->role,
                ] : null;
            }),
            'decision_reason' => $this->decision_reason,
            'placement' => new PlacementResource($this->whenLoaded('placement')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
