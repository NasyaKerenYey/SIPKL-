<?php

namespace App\Http\Controllers\Api\Mentor;

use App\Http\Controllers\Controller;
use App\Http\Requests\SubmitIndustryScoresRequest;
use App\Http\Resources\AssessmentResource;
use App\Models\Assessment;
use App\Models\Placement;
use App\Services\AssessmentService;
use Illuminate\Http\Request;

class AssessmentController extends Controller
{
    public function __construct(private AssessmentService $assessmentService)
    {
    }

    public function index(Request $request)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $assessments = Assessment::whereHas('placement', function ($q) use ($mentor) {
            $q->where('mentor_id', $mentor->id);
        })
            ->with(['placement.siswa.user', 'placement.perusahaan', 'placement.pklPeriod', 'scheme', 'scores.evaluator', 'finalizer'])
            ->orderByDesc('id')
            ->paginate(50);

        return AssessmentResource::collection($assessments);
    }

    public function showByPlacement(Request $request, Placement $placement)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        if ($placement->mentor_id !== $mentor->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $assessment = $this->assessmentService->getOrCreateForPlacement($placement);
        $assessment->load(['placement.siswa.user', 'placement.perusahaan', 'placement.pklPeriod', 'scheme', 'scores.evaluator', 'finalizer']);

        return response()->json([
            'data' => new AssessmentResource($assessment),
        ]);
    }

    public function submitIndustryScores(SubmitIndustryScoresRequest $request, Assessment $assessment)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $assessment->load('placement');
        if ($assessment->placement->mentor_id !== $mentor->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $scores = $request->only(['tp1', 'tp2', 'tp3', 'tp4', 'technical', 'attitude']);

        $updated = $this->assessmentService->submitScores(
            $assessment,
            $request->user(),
            $scores,
            'mentor'
        );

        return response()->json([
            'message' => 'Nilai IDUKA berhasil disimpan.',
            'data' => new AssessmentResource($updated),
        ]);
    }

    public function finalize(Request $request, Assessment $assessment)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $assessment->load('placement');
        if ($assessment->placement->mentor_id !== $mentor->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $finalized = $this->assessmentService->finalizeNormal($assessment, $request->user());

        return response()->json([
            'message' => 'Penilaian berhasil difinalisasi.',
            'data' => new AssessmentResource($finalized),
        ]);
    }
}
