<?php

namespace App\Http\Controllers\Api\Mentor;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\SubmitIndustryScoresRequest;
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
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $assessments = Assessment::whereHas('placement', function ($q) use ($mentor) {
            $q->where('mentor_id', $mentor->id);
        })
            ->with(['placement.siswa.user', 'placement.perusahaan', 'scheme', 'scores.evaluator', 'finalizer'])
            ->orderByDesc('id')
            ->paginate(15);

        return AssessmentResource::collection($assessments);
    }

    public function showByPlacement(Request $request, Placement $placement)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        if ($placement->mentor_id !== $mentor->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $assessment = $this->assessmentService->getOrCreateForPlacement($placement);
        $assessment->load(['placement.siswa.user', 'scheme', 'scores.evaluator', 'finalizer']);

        return response()->json([
            'data' => new AssessmentResource($assessment),
        ]);
    }

    public function submitIndustryScores(SubmitIndustryScoresRequest $request, Assessment $assessment)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $assessment->load('placement');
        if ($assessment->placement->mentor_id !== $mentor->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $scores = $request->only(['technical', 'attitude']);

        $updated = $this->assessmentService->submitScores(
            $assessment,
            $request->user(),
            $scores
        );

        $before = $assessment->toArray();

        $scores = $request->only(['technical', 'attitude']);

        $updated = $this->assessmentService->submitScores(
            $assessment,
            $request->user(),
            $scores
        );

        $after = $updated->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'mentor.assessment.scores_submitted',
            Assessment::class,
            $assessment->id,
            null,
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($after),
            $request
        );

        return response()->json([
            'message' => 'Industry scores submitted successfully',
            'data' => new AssessmentResource($updated),
        ]);
    }

    public function finalize(Request $request, Assessment $assessment)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $assessment->load('placement');
        if ($assessment->placement->mentor_id !== $mentor->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $before = $assessment->toArray();

        $finalized = $this->assessmentService->finalizeNormal($assessment, $request->user());

        $after = $finalized->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'mentor.assessment.finalized',
            Assessment::class,
            $assessment->id,
            null,
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($after),
            $request
        );

        return response()->json([
            'message' => 'Assessment finalized successfully',
            'data' => new AssessmentResource($finalized),
        ]);
    }
}
