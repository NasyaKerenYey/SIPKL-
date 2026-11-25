<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EarlyLeaveRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'placement_id' => $this->placement_id,
            'date' => $this->date?->format('Y-m-d'),
            'requested_time' => $this->requested_time
                ? Carbon::parse($this->requested_time)->format('H:i')
                : null,
            'reason' => $this->reason,
            'status' => $this->status,
            'approved_by' => $this->approved_by,
            'approved_by_user' => $this->whenLoaded('approvedBy', function () {
                return $this->approvedBy ? [
                    'id' => $this->approvedBy->id,
                    'name' => $this->approvedBy->name,
                    'role' => $this->approvedBy->role,
                ] : null;
            }),
            'approved_at' => $this->approved_at?->toIso8601String(),
            'decision_reason' => $this->decision_reason,
            'placement' => new PlacementResource($this->whenLoaded('placement')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
