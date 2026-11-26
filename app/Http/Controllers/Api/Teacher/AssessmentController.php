<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\SubmitAcademicScoresRequest;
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
        $guru = $request->user()->guru;

        if (!$guru) {
            return response()->json(['message' => 'Teacher profile not found'], 404);
        }

        $assessments = Assessment::whereHas('placement', function ($q) use ($guru) {
            $q->where('teacher_id', $guru->id);
        })
            ->with(['placement.siswa.user', 'placement.perusahaan', 'scheme', 'scores.evaluator', 'finalizer'])
            ->orderByDesc('id')
            ->paginate(15);

        return AssessmentResource::collection($assessments);
    }

    public function showByPlacement(Request $request, Placement $placement)
    {
        $guru = $request->user()->guru;

        if (!$guru) {
            return response()->json(['message' => 'Teacher profile not found'], 404);
        }

        if ($placement->teacher_id !== $guru->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $assessment = $this->assessmentService->getOrCreateForPlacement($placement);
        $assessment->load(['placement.siswa.user', 'scheme', 'scores.evaluator', 'finalizer']);

        return response()->json([
            'data' => new AssessmentResource($assessment),
        ]);
    }

    public function submitAcademicScores(SubmitAcademicScoresRequest $request, Assessment $assessment)
    {
        $guru = $request->user()->guru;

        if (!$guru) {
            return response()->json(['message' => 'Teacher profile not found'], 404);
        }

        $assessment->load('placement');
        if ($assessment->placement->teacher_id !== $guru->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $before = $assessment->toArray();

        $scores = $request->only(['academic', 'report']);

        $updated = $this->assessmentService->submitScores(
            $assessment,
            $request->user(),
            $scores
        );

        $after = $updated->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'teacher.assessment.scores_submitted',
            Assessment::class,
            $assessment->id,
            null,
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Academic scores submitted successfully',
            'data' => new AssessmentResource($updated),
        ]);
    }

    public function finalize(Request $request, Assessment $assessment)
    {
        $guru = $request->user()->guru;

        if (!$guru) {
            return response()->json(['message' => 'Teacher profile not found'], 404);
        }

        $assessment->load('placement');
        if ($assessment->placement->teacher_id !== $guru->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $before = $assessment->toArray();

        $finalized = $this->assessmentService->finalizeNormal($assessment, $request->user());

        $after = $finalized->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'teacher.assessment.finalized',
            Assessment::class,
            $assessment->id,
            null,
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Assessment finalized successfully',
            'data' => new AssessmentResource($finalized),
        ]);
    }
}
