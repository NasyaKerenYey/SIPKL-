<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'placement_id' => $this->placement_id,
            'title' => $this->title,
            'description' => $this->description,
            'status' => $this->status,
            'review_status' => $this->status === 'completed' ? 'approved' : 'pending',
            'reviewed_at' => $this->completed_at?->toIso8601String() ?? ($this->status === 'completed' ? $this->updated_at?->toIso8601String() : null),
            'started_at' => $this->started_at?->format('Y-m-d'),
            'completed_at' => $this->completed_at?->format('Y-m-d'),
            'created_by' => $this->created_by,
            'created_by_user' => $this->whenLoaded('createdBy', function () {
                return $this->createdBy ? [
                    'id' => $this->createdBy->id,
                    'name' => $this->createdBy->name,
                    'role' => $this->createdBy->role,
                ] : null;
            }),
            'placement' => new PlacementResource($this->whenLoaded('placement')),
            'updates' => ProjectUpdateResource::collection($this->whenLoaded('updates')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
