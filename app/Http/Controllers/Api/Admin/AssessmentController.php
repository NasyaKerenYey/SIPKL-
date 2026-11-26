<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\EmergencyFinalizeAssessmentRequest;
use App\Http\Resources\AssessmentResource;
use App\Models\Assessment;
use App\Models\Placement;
use App\Services\AssessmentService;
use App\Services\AuditService;
use Illuminate\Http\Request;

class AssessmentController extends BaseController
{
    public function __construct(private AssessmentService $assessmentService)
    {
    }

    public function index(Request $request)
    {
        $sekolahId = $this->userSchoolId($request);

        $assessments = Assessment::with(['placement.siswa.user', 'placement.perusahaan', 'scheme', 'scores.evaluator', 'finalizer'])
            ->when($sekolahId, function ($q) use ($sekolahId) {
                $q->whereHas('placement.pklPeriod', fn ($pq) => $pq->where('sekolah_id', $sekolahId));
            })
            ->when($request->pkl_period_id, function ($q, $periodId) {
                $q->whereHas('placement', fn ($pq) => $pq->where('pkl_period_id', $periodId));
            })
            ->when($request->status, fn ($q, $status) => $q->where('status', $status))
            ->when($request->placement_id, fn ($q, $placementId) => $q->where('placement_id', $placementId))
            ->orderByDesc('id')
            ->paginate(15);

        return $this->paginateResponse(
            AssessmentResource::collection($assessments),
            [
                'current_page' => $assessments->currentPage(),
                'last_page' => $assessments->lastPage(),
                'per_page' => $assessments->perPage(),
                'total' => $assessments->total(),
            ]
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'placement_id' => ['required', 'integer', 'exists:placements,id'],
            'scheme_id' => ['nullable', 'integer', 'exists:assessment_schemes,id'],
        ]);

        $placement = Placement::with('pklPeriod')->findOrFail($validated['placement_id']);
        $sekolahId = $this->userSchoolId($request);

        if ($sekolahId && $placement->pklPeriod->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('Placement not found.', 404);
        }

        $existing = Assessment::where('placement_id', $placement->id)
            ->when(!empty($validated['scheme_id']), fn ($q) => $q->where('scheme_id', $validated['scheme_id']))
            ->first();

        if ($existing) {
            return $this->errorResponse('Assessment already exists for this placement.', 409);
        }

        $assessment = $this->assessmentService->getOrCreateForPlacement(
            $placement,
            $validated['scheme_id'] ?? null
        );

        AuditService::log(
            $request->user()->id,
            'admin.assessment.created',
            Assessment::class,
            $assessment->id,
            null,
            null,
            null,
            $request
        );

        return $this->successResponse(
            new AssessmentResource($assessment->load(['scheme', 'scores', 'placement'])),
            'Assessment initialized successfully',
            201
        );
    }

    public function show(Request $request, Assessment $assessment)
    {
        $sekolahId = $this->userSchoolId($request);
        $assessment->load(['placement.pklPeriod', 'placement.siswa.user', 'placement.perusahaan', 'scheme', 'scores.evaluator', 'finalizer', 'finalizations.actor']);

        if ($sekolahId && $assessment->placement->pklPeriod->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('Assessment not found.', 404);
        }

        return $this->successResponse(new AssessmentResource($assessment));
    }

    public function emergencyFinalize(EmergencyFinalizeAssessmentRequest $request, Placement $placement)
    {
        $sekolahId = $this->userSchoolId($request);
        $placement->load('pklPeriod');

        if ($sekolahId && $placement->pklPeriod->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('Placement not found.', 404);
        }

        $before = $placement->toArray();

        $assessment = $this->assessmentService->emergencyFinalize(
            $placement,
            $request->user(),
            $request->input('scores', []),
            $request->input('reason'),
            $request->file('evidence')
        );

        $after = $assessment->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'admin.assessment.emergency_finalized',
            Assessment::class,
            $assessment->id,
            $request->input('reason'),
            $before,
            $after,
            $request
        );

        return $this->successResponse(
            new AssessmentResource($assessment),
            'Assessment emergency finalized successfully'
        );
    }

    public function release(Request $request, Assessment $assessment)
    {
        $sekolahId = $this->userSchoolId($request);
        $assessment->load('placement.pklPeriod');

        if ($sekolahId && $assessment->placement->pklPeriod->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('Assessment not found.', 404);
        }

        $before = $assessment->toArray();

        $released = $this->assessmentService->release($assessment);

        $after = $released->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'admin.assessment.released',
            Assessment::class,
            $assessment->id,
            null,
            $before,
            $after,
            $request
        );

        return $this->successResponse(
            new AssessmentResource($released),
            'Assessment released to student successfully'
        );
    }
}
