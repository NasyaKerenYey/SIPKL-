<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['project_id', 'author_id', 'date', 'progress_percent', 'note', 'evidence_id', 'status'])]
class ProjectUpdate extends Model
{
    protected $casts = [
        'date' => 'date',
        'progress_percent' => 'integer',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function evidence(): BelongsTo
    {
        return $this->belongsTo(Attachment::class, 'evidence_id');
    }
}
