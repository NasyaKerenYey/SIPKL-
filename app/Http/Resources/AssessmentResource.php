<?php

namespace App\Http\Resources;

use App\Services\AssessmentService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AssessmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $summary = null;
        $mentorMaxRev = 0;
        $guruMaxRev = 0;
        if ($this->relationLoaded('scores')) {
            $summary = app(AssessmentService::class)->computeFourTpSummary($this->resource);
            $mentorMaxRev = (int) ($this->scores
                ->filter(fn ($sc) => in_array($sc->evaluator_role ?? $sc->evaluator?->role ?? 'mentor', ['mentor', 'admin'], true))
                ->max('revision_count') ?? 0);
            $guruMaxRev = (int) ($this->scores
                ->filter(fn ($sc) => ($sc->evaluator_role ?? $sc->evaluator?->role ?? 'mentor') === 'guru')
                ->max('revision_count') ?? 0);
        }

        return [
            'id' => $this->id,
            'placement_id' => $this->placement_id,
            'scheme_id' => $this->scheme_id,
            'status' => $this->status,
            'calculated_total' => $this->calculated_total,
            'nilai_rata_rata' => $summary['nilai_rata_rata'] ?? $this->calculated_total,
            'rata_iduka' => $summary['rata_iduka'] ?? null,
            'rata_guru' => $summary['rata_guru'] ?? null,
            'rekap_tp' => $summary['rows'] ?? [],
            'complete_iduka' => $summary['complete_iduka'] ?? false,
            'complete_guru' => $summary['complete_guru'] ?? false,
            'mentor_revision_count' => $mentorMaxRev,
            'guru_revision_count' => $guruMaxRev,
            'mentor_locked' => in_array($this->status, ['finalized', 'released'], true) || $mentorMaxRev >= 1,
            'guru_locked' => in_array($this->status, ['finalized', 'released'], true) || $guruMaxRev >= 1,
            'finalized_at' => $this->finalized_at?->toIso8601String(),
            'finalized_by' => $this->finalized_by,
            'finalizer' => $this->whenLoaded('finalizer', function () {
                return $this->finalizer ? [
                    'id' => $this->finalizer->id,
                    'name' => $this->finalizer->name,
                    'role' => $this->finalizer->role,
                ] : null;
            }),
            'scheme' => new AssessmentSchemeResource($this->whenLoaded('scheme')),
            'scores' => AssessmentScoreResource::collection($this->whenLoaded('scores')),
            'finalizations' => AssessmentFinalizationResource::collection($this->whenLoaded('finalizations')),
            'placement' => new PlacementResource($this->whenLoaded('placement')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
