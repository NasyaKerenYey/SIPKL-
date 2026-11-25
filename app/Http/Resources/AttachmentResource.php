<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AttachmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'mime_type' => $this->mime_type,
            'size' => $this->size,
            'hash' => $this->hash,
            'uploader_id' => $this->uploader_id,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
