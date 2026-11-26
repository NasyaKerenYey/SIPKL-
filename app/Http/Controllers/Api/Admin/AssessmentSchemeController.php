<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreAssessmentSchemeRequest;
use App\Http\Requests\UpdateAssessmentSchemeRequest;
use App\Http\Resources\AssessmentSchemeResource;
use App\Models\AssessmentScheme;
use App\Models\PklPeriod;
use App\Services\AuditService;
use Illuminate\Http\Request;

class AssessmentSchemeController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahId = $this->userSchoolId($request);

        $schemes = AssessmentScheme::with('period')
            ->when($sekolahId, function ($q) use ($sekolahId) {
                $q->whereHas('period', fn ($pq) => $pq->where('sekolah_id', $sekolahId));
            })
            ->when($request->period_id, fn ($q, $periodId) => $q->where('period_id', $periodId))
            ->orderByDesc('id')
            ->paginate(15);

        return $this->paginateResponse(
            AssessmentSchemeResource::collection($schemes),
            [
                'current_page' => $schemes->currentPage(),
                'last_page' => $schemes->lastPage(),
                'per_page' => $schemes->perPage(),
                'total' => $schemes->total(),
            ]
        );
    }

    public function store(StoreAssessmentSchemeRequest $request)
    {
        $sekolahId = $this->userSchoolId($request);
        $period = PklPeriod::findOrFail($request->period_id);

        if ($sekolahId && $period->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('PKL period does not belong to your school.', 403);
        }

        $latestVersion = AssessmentScheme::where('period_id', $period->id)->max('version') ?? 0;

        $scheme = AssessmentScheme::create([
            'period_id' => $period->id,
            'name' => $request->name,
            'version' => $latestVersion + 1,
            'weight_technical' => $request->weight_technical,
            'weight_attitude' => $request->weight_attitude,
            'weight_academic' => $request->weight_academic,
            'weight_report' => $request->weight_report,
            'max_score' => $request->input('max_score', 100),
        ]);

        AuditService::log(
            $request->user()->id,
            'admin.assessment_scheme.created',
            AssessmentScheme::class,
            $scheme->id,
            null,
            null,
            $this->sanitizeForAudit($scheme->fresh('period')->toArray()),
            $request
        );

        return $this->successResponse(
            new AssessmentSchemeResource($scheme->load('period')),
            'Assessment scheme created successfully',
            201
        );
    }

    public function show(Request $request, AssessmentScheme $assessmentScheme)
    {
        $sekolahId = $this->userSchoolId($request);
        $assessmentScheme->load('period');

        if ($sekolahId && $assessmentScheme->period->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('Assessment scheme not found.', 404);
        }

        return $this->successResponse(new AssessmentSchemeResource($assessmentScheme));
    }

    public function update(UpdateAssessmentSchemeRequest $request, AssessmentScheme $assessmentScheme)
    {
        $sekolahId = $this->userSchoolId($request);
        $assessmentScheme->load('period');

        if ($sekolahId && $assessmentScheme->period->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('Assessment scheme not found.', 404);
        }

        $hasFrozenAssessments = $assessmentScheme->assessments()
            ->where(function ($q) {
                $q->whereIn('status', ['scoring', 'finalized', 'released'])
                    ->orWhereHas('scores');
            })
            ->exists();

        $changingScoringConfig = $request->hasAny([
            'weight_technical',
            'weight_attitude',
            'weight_academic',
            'weight_report',
            'max_score',
        ]);

        if ($hasFrozenAssessments && $changingScoringConfig) {
            return $this->errorResponse(
                'Cannot modify weights or max score because evaluation has already started under this scheme.',
                409
            );
        }

        $before = $assessmentScheme->toArray();

        $assessmentScheme->update($request->only([
            'name',
            'weight_technical',
            'weight_attitude',
            'weight_academic',
            'weight_report',
            'max_score',
        ]));

        $after = $assessmentScheme->fresh('period')->toArray();

        AuditService::log(
            $request->user()->id,
            'admin.assessment_scheme.updated',
            AssessmentScheme::class,
            $assessmentScheme->id,
            null,
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($after),
            $request
        );

        return $this->successResponse(
            new AssessmentSchemeResource($assessmentScheme->fresh('period')),
            'Assessment scheme updated successfully'
        );
    }
}
