<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable(['disk', 'key', 'mime_type', 'size', 'hash', 'uploader_id', 'ownable_type', 'ownable_id'])]
class Attachment extends Model
{
    protected $casts = [
        'size' => 'integer',
        'ownable_type' => 'string',
    ];

    public function uploader()
    {
        return $this->belongsTo(User::class, 'uploader_id');
    }
}
