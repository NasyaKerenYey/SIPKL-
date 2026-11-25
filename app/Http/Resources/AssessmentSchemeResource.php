<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AssessmentSchemeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'period_id' => $this->period_id,
            'name' => $this->name,
            'version' => $this->version,
            'weight_technical' => $this->weight_technical,
            'weight_attitude' => $this->weight_attitude,
            'weight_academic' => $this->weight_academic,
            'weight_report' => $this->weight_report,
            'max_score' => $this->max_score,
            'period' => new PklPeriodResource($this->whenLoaded('period')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
