<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Requests\SubmitAcademicScoresRequest;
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
        $guru = $request->user()->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $assessments = Assessment::whereHas('placement', function ($q) use ($guru) {
            $q->where('teacher_id', $guru->id);
        })
            ->with(['placement.siswa.user', 'placement.perusahaan', 'placement.pklPeriod', 'scheme', 'scores.evaluator', 'finalizer'])
            ->orderByDesc('id')
            ->paginate(50);

        return AssessmentResource::collection($assessments);
    }

    public function showByPlacement(Request $request, Placement $placement)
    {
        $guru = $request->user()->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        if ($placement->teacher_id !== $guru->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $assessment = $this->assessmentService->getOrCreateForPlacement($placement);
        $assessment->load(['placement.siswa.user', 'placement.perusahaan', 'placement.pklPeriod', 'scheme', 'scores.evaluator', 'finalizer']);

        return response()->json([
            'data' => new AssessmentResource($assessment),
        ]);
    }

    public function submitAcademicScores(SubmitAcademicScoresRequest $request, Assessment $assessment)
    {
        $guru = $request->user()->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $assessment->load('placement');
        if ($assessment->placement->teacher_id !== $guru->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $scores = $request->only(['tp1', 'tp2', 'tp3', 'tp4', 'academic', 'report']);

        $updated = $this->assessmentService->submitScores(
            $assessment,
            $request->user(),
            $scores,
            'guru'
        );

        return response()->json([
            'message' => 'Nilai Guru Pembimbing berhasil disimpan.',
            'data' => new AssessmentResource($updated),
        ]);
    }

    public function finalize(Request $request, Assessment $assessment)
    {
        $guru = $request->user()->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $assessment->load('placement');
        if ($assessment->placement->teacher_id !== $guru->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $finalized = $this->assessmentService->finalizeNormal($assessment, $request->user());

        return response()->json([
            'message' => 'Penilaian berhasil difinalisasi.',
            'data' => new AssessmentResource($finalized),
        ]);
    }
}
