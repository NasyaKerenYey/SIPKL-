<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AssessmentScoreResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'assessment_id' => $this->assessment_id,
            'category' => $this->category,
            'score' => $this->score,
            'evaluator_id' => $this->evaluator_id,
            'evaluator_role' => $this->evaluator_role ?? $this->evaluator?->role ?? 'mentor',
            'evaluator' => $this->whenLoaded('evaluator', function () {
                return [
                    'id' => $this->evaluator->id,
                    'name' => $this->evaluator->name,
                    'role' => $this->evaluator->role,
                ];
            }),
            'comment' => $this->comment,
            'revision_count' => (int) ($this->revision_count ?? 0),
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
