<?php

namespace App\Http\Resources;

use App\Models\Attachment;
use App\Models\AttendanceDay;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AttendanceDayResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $photoUrl = $this->evidence_id ? "/api/files/{$this->evidence_id}" : null;

        $checkoutAttachment = null;
        if ($this->check_out_at) {
            $checkoutAttachment = Attachment::where("ownable_type", AttendanceDay::class)
                ->where("ownable_id", $this->id)
                ->when($this->evidence_id, fn ($q) => $q->where("id", "!=", $this->evidence_id))
                ->orderByDesc("id")
                ->first();
        }
        $checkoutPhotoUrl = $checkoutAttachment ? "/api/files/{$checkoutAttachment->id}" : null;

        return [
            'id' => $this->id,
            'placement_id' => $this->placement_id,
            'local_date' => $this->local_date->format('Y-m-d'),
            'check_in_at' => $this->check_in_at?->toIso8601String(),
            'check_out_at' => $this->check_out_at?->toIso8601String(),
            'check_in' => $this->check_in_at ? [
                'timestamp' => $this->check_in_at->toIso8601String(),
                'latitude' => $this->check_in_lat,
                'longitude' => $this->check_in_lng,
                'distance_meters' => $this->check_in_distance,
                'status' => $this->check_in_status,
            ] : null,
            'check_out' => $this->check_out_at ? [
                'timestamp' => $this->check_out_at->toIso8601String(),
                'latitude' => $this->check_out_lat,
                'longitude' => $this->check_out_lng,
                'distance_meters' => $this->check_out_distance,
            ] : null,
            'checkout_status' => $this->checkout_status,
            'daily_status' => $this->daily_status,
            'review_status' => $this->review_status,
            'mentor_note' => $this->mentor_note,
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'corrected_at' => $this->corrected_at?->toIso8601String(),
            'evidence_id' => $this->evidence_id,
            'photo_url' => $photoUrl,
            'evidence_url' => $photoUrl,
            'checkout_evidence_id' => $checkoutAttachment?->id,
            'checkout_photo_url' => $checkoutPhotoUrl,
            'created_at' => $this->created_at->toIso8601String(),
            'updated_at' => $this->updated_at->toIso8601String(),
        ];
    }
}