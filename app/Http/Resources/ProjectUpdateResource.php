<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectUpdateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'date' => $this->date?->format('Y-m-d'),
            'progress_percent' => $this->progress_percent,
            'note' => $this->note,
            'evidence_id' => $this->evidence_id,
            'evidence' => new AttachmentResource($this->whenLoaded('evidence')),
            'status' => $this->status,
            'author_id' => $this->author_id,
            'author' => $this->whenLoaded('author', function () {
                return $this->author ? [
                    'id' => $this->author->id,
                    'name' => $this->author->name,
                    'role' => $this->author->role,
                ] : null;
            }),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
