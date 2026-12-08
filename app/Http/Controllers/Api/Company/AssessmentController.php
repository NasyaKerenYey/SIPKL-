<?php

namespace App\Http\Controllers\Api\Company;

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
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $assessments = Assessment::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $perusahaan->id))
            ->with(['placement.siswa.user', 'placement.perusahaan', 'placement.pklPeriod', 'scheme', 'scores.evaluator', 'finalizer'])
            ->orderByDesc('id')
            ->paginate(50);

        return AssessmentResource::collection($assessments);
    }

    public function showByPlacement(Request $request, Placement $placement)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        if ((int) $placement->perusahaan_id !== (int) $perusahaan->id) {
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
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $assessment->load('placement');
        if ((int) $assessment->placement->perusahaan_id !== (int) $perusahaan->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $before = $assessment->toArray();
        $scores = $request->only(['tp1', 'tp2', 'tp3', 'tp4', 'technical', 'attitude']);

        $updated = $this->assessmentService->submitScores(
            $assessment,
            $request->user(),
            $scores,
            'mentor'
        );

        $after = $updated->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'company.assessment.scores_submitted',
            Assessment::class,
            $assessment->id,
            null,
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($after),
            $request
        );

        return response()->json([
            'message' => 'Nilai IDUKA berhasil disimpan.',
            'data' => new AssessmentResource($updated),
        ]);
    }

    public function finalize(Request $request, Assessment $assessment)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $assessment->load('placement');
        if ((int) $assessment->placement->perusahaan_id !== (int) $perusahaan->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $before = $assessment->toArray();
        $finalized = $this->assessmentService->finalizeNormal($assessment, $request->user());
        $after = $finalized->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'company.assessment.finalized',
            Assessment::class,
            $assessment->id,
            null,
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($after),
            $request
        );

        return response()->json([
            'message' => 'Penilaian berhasil difinalisasi.',
            'data' => new AssessmentResource($finalized),
        ]);
    }
}