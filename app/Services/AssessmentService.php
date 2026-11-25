<?php

namespace App\Services;

use App\Models\Assessment;
use App\Models\AssessmentFinalization;
use App\Models\AssessmentScheme;
use App\Models\AssessmentScore;
use App\Models\Placement;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AssessmentService
{
    public const REQUIRED_CATEGORIES = ['technical', 'attitude', 'academic', 'report'];
    public const INDUSTRY_CATEGORIES = ['technical', 'attitude'];

    public function __construct(private AttachmentService $attachmentService)
    {
    }

    public function getOrCreateForPlacement(Placement $placement, ?int $schemeId = null): Assessment
    {
        $existing = Assessment::where('placement_id', $placement->id)
            ->when($schemeId, fn ($q) => $q->where('scheme_id', $schemeId))
            ->latest('id')
            ->first();

        if ($existing) {
            return $existing;
        }

        $scheme = $schemeId
            ? AssessmentScheme::where('id', $schemeId)
                ->where('period_id', $placement->pkl_period_id)
                ->first()
            : AssessmentScheme::where('period_id', $placement->pkl_period_id)
                ->orderByDesc('version')
                ->first();

        if (!$scheme) {
            abort(422, 'No assessment scheme configured for this PKL period.');
        }

        return Assessment::create([
            'placement_id' => $placement->id,
            'scheme_id' => $scheme->id,
            'status' => 'draft',
        ]);
    }

    public function submitScores(Assessment $assessment, User $evaluator, array $scoresByCategory): Assessment
    {
        if (in_array($assessment->status, ['finalized', 'released'], true)) {
            abort(409, 'Assessment has already been finalized and cannot be modified.');
        }

        $assessment->loadMissing('scheme');
        $maxScore = $assessment->scheme->max_score;

        foreach ($scoresByCategory as $category => $payload) {
            $scoreValue = (int) $payload['score'];
            if ($scoreValue < 0 || $scoreValue > $maxScore) {
                throw ValidationException::withMessages([
                    $category => ["Score for {$category} must be between 0 and {$maxScore}."],
                ]);
            }
        }

        return DB::transaction(function () use ($assessment, $evaluator, $scoresByCategory) {
            $locked = Assessment::where('id', $assessment->id)->lockForUpdate()->firstOrFail();

            if (in_array($locked->status, ['finalized', 'released'], true)) {
                abort(409, 'Assessment has already been finalized and cannot be modified.');
            }

            foreach ($scoresByCategory as $category => $payload) {
                AssessmentScore::updateOrCreate(
                    [
                        'assessment_id' => $locked->id,
                        'category' => $category,
                    ],
                    [
                        'score' => (int) $payload['score'],
                        'evaluator_id' => $evaluator->id,
                        'comment' => $payload['comment'] ?? null,
                        'submitted_at' => now(),
                    ]
                );
            }

            if ($locked->status === 'draft') {
                $locked->update(['status' => 'scoring']);
            }

            return $locked->fresh(['scheme', 'scores.evaluator', 'finalizer', 'finalizations.actor']);
        });
    }

    public function finalizeNormal(Assessment $assessment, User $actor): Assessment
    {
        return DB::transaction(function () use ($assessment, $actor) {
            $locked = Assessment::where('id', $assessment->id)
                ->with(['scheme', 'scores'])
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($locked->status, ['finalized', 'released'], true)) {
                abort(409, 'Assessment has already been finalized.');
            }

            $total = $this->calculateWeightedTotal($locked);

            $locked->update([
                'status' => 'finalized',
                'calculated_total' => $total,
                'finalized_at' => now(),
                'finalized_by' => $actor->id,
            ]);

            AssessmentFinalization::create([
                'assessment_id' => $locked->id,
                'actor_id' => $actor->id,
                'source' => 'normal',
                'reason' => null,
                'evidence_id' => null,
            ]);

            return $locked->fresh(['scheme', 'scores.evaluator', 'finalizer', 'finalizations.actor']);
        });
    }

    public function emergencyFinalize(
        Placement $placement,
        User $admin,
        array $scoresByCategory,
        string $reason,
        UploadedFile $evidenceFile
    ): Assessment {
        $placement->loadMissing(['mentor.user', 'pklPeriod']);

        $mentorMissingOrInactive = !$placement->mentor_id
            || !$placement->mentor
            || !$placement->mentor->user
            || !$placement->mentor->user->is_active;
        $isTerminated = $placement->status === 'terminated';
        $isPeriodEnded = $placement->pklPeriod
            && now()->toDateString() > $placement->pklPeriod->end_date->toDateString();

        if (!$mentorMissingOrInactive && !$isTerminated && !$isPeriodEnded) {
            abort(422, 'Finalisasi darurat hanya diizinkan jika mentor tidak aktif, penempatan diputus, atau periode PKL telah berakhir.');
        }

        $assessment = $this->getOrCreateForPlacement($placement);

        if (in_array($assessment->status, ['finalized', 'released'], true)) {
            abort(409, 'Assessment has already been finalized.');
        }

        $assessment->loadMissing(['scheme', 'scores']);
        $maxScore = $assessment->scheme->max_score;
        $allowedScores = array_intersect_key($scoresByCategory, array_flip(self::INDUSTRY_CATEGORIES));

        foreach ($allowedScores as $category => $payload) {
            $scoreValue = (int) $payload['score'];
            if ($scoreValue < 0 || $scoreValue > $maxScore) {
                throw ValidationException::withMessages([
                    "scores.{$category}" => ["Score for {$category} must be between 0 and {$maxScore}."],
                ]);
            }
        }

        $attachment = $this->attachmentService->store(
            $evidenceFile,
            $admin->id,
            AssessmentFinalization::class,
            null
        );

        try {
            return DB::transaction(function () use ($assessment, $admin, $allowedScores, $reason, $attachment) {
                $locked = Assessment::where('id', $assessment->id)
                    ->with('scheme')
                    ->lockForUpdate()
                    ->firstOrFail();

                if (in_array($locked->status, ['finalized', 'released'], true)) {
                    abort(409, 'Assessment has already been finalized.');
                }

                foreach ($allowedScores as $category => $payload) {
                    AssessmentScore::updateOrCreate(
                        [
                            'assessment_id' => $locked->id,
                            'category' => $category,
                        ],
                        [
                            'score' => (int) $payload['score'],
                            'evaluator_id' => $admin->id,
                            'comment' => $payload['comment'] ?? null,
                            'submitted_at' => now(),
                        ]
                    );
                }

                $locked->load('scores');
                $total = $this->calculateWeightedTotal($locked);

                $locked->update([
                    'status' => 'finalized',
                    'calculated_total' => $total,
                    'finalized_at' => now(),
                    'finalized_by' => $admin->id,
                ]);

                $finalization = AssessmentFinalization::create([
                    'assessment_id' => $locked->id,
                    'actor_id' => $admin->id,
                    'source' => 'emergency',
                    'reason' => $reason,
                    'evidence_id' => $attachment->id,
                ]);

                $attachment->update(['ownable_id' => $finalization->id]);

                return $locked->fresh(['scheme', 'scores.evaluator', 'finalizer', 'finalizations.actor']);
            });
        } catch (\Throwable $e) {
            $this->attachmentService->delete($attachment);
            throw $e;
        }
    }

    public function release(Assessment $assessment): Assessment
    {
        if ($assessment->status === 'released') {
            abort(409, 'Assessment has already been released.');
        }

        if ($assessment->status !== 'finalized') {
            abort(409, 'Assessment must be finalized before it can be released.');
        }

        $assessment->update(['status' => 'released']);

        return $assessment->fresh(['scheme', 'scores.evaluator', 'finalizer', 'finalizations.actor']);
    }

    public function calculateWeightedTotal(Assessment $assessment): int
    {
        $scoresByCategory = $assessment->scores->keyBy('category');
        $missing = array_values(array_diff(self::REQUIRED_CATEGORIES, $scoresByCategory->keys()->all()));

        if (!empty($missing)) {
            abort(409, 'Cannot finalize incomplete assessment. Missing categories: ' . implode(', ', $missing));
        }

        $scheme = $assessment->scheme;

        $weightedSum =
            ($scoresByCategory['technical']->score * $scheme->weight_technical) +
            ($scoresByCategory['attitude']->score * $scheme->weight_attitude) +
            ($scoresByCategory['academic']->score * $scheme->weight_academic) +
            ($scoresByCategory['report']->score * $scheme->weight_report);

        return (int) round($weightedSum / 100);
    }
}
