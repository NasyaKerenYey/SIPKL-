<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['period_id', 'name', 'version', 'weight_technical', 'weight_attitude', 'weight_academic', 'weight_report', 'max_score'])]
class AssessmentScheme extends Model
{
    public function period()
    {
        return $this->belongsTo(PklPeriod::class);
    }

    public function assessments()
    {
        return $this->hasMany(Assessment::class, 'scheme_id');
    }
}
