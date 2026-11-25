<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DailyJournalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'placement_id' => $this->placement_id,
            'local_date' => $this->local_date->format('Y-m-d'),
            'description' => $this->description,
            'status' => $this->status,
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'verified_at' => $this->verified_at?->toIso8601String(),
            'reviewed_by' => $this->reviewed_by,
            'reviewer' => $this->whenLoaded('reviewer', function () {
                return [
                    'id' => $this->reviewer->id,
                    'name' => $this->reviewer->name,
                ];
            }),
            'latest_review' => $this->whenLoaded('reviews', function () {
                $latest = $this->reviews->sortByDesc('created_at')->first();
                return $latest ? [
                    'decision' => $latest->decision,
                    'comment' => $latest->comment,
                    'reviewed_at' => $latest->created_at->toIso8601String(),
                ] : null;
            }),
            'created_at' => $this->created_at->toIso8601String(),
            'updated_at' => $this->updated_at->toIso8601String(),
        ];
    }
}
