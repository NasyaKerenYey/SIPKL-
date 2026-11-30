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
    public const TP_CATEGORIES = ['tp1', 'tp2', 'tp3', 'tp4'];
    public const REQUIRED_CATEGORIES = ['technical', 'attitude'];
    public const INDUSTRY_CATEGORIES = ['tp1', 'tp2', 'tp3', 'tp4', 'technical', 'attitude'];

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
            $scheme = AssessmentScheme::create([
                'period_id' => $placement->pkl_period_id,
                'name' => 'Skema Penilaian PKL (4 Tujuan Pembelajaran)',
                'version' => 1,
                'weight_technical' => 25,
                'weight_attitude' => 25,
                'weight_academic' => 25,
                'weight_report' => 25,
                'max_score' => 100,
            ]);
        }

        return Assessment::create([
            'placement_id' => $placement->id,
            'scheme_id' => $scheme->id,
            'status' => 'draft',
        ]);
    }

    public function submitScores(
        Assessment $assessment,
        User $evaluator,
        array $scoresByCategory,
        ?string $roleOverride = null
    ): Assessment {
        if (in_array($assessment->status, ['finalized', 'released'], true)) {
            abort(409, 'Penilaian sudah difinalisasi dan tidak dapat diubah lagi.');
        }

        $assessment->loadMissing('scheme');
        $maxScore = $assessment->scheme?->max_score ?? 100;
        $role = $roleOverride ?? ($evaluator->role === 'guru' ? 'guru' : ($evaluator->role === 'admin' ? 'admin' : 'mentor'));

        foreach ($scoresByCategory as $category => $payload) {
            if (!is_array($payload) || !array_key_exists('score', $payload)) {
                continue;
            }
            $scoreValue = (int) $payload['score'];
            if ($scoreValue < 0 || $scoreValue > $maxScore) {
                throw ValidationException::withMessages([
                    $category => ["Nilai {$category} harus berada di antara 0 dan {$maxScore}."],
                ]);
            }
        }

        return DB::transaction(function () use ($assessment, $evaluator, $scoresByCategory, $role) {
            $locked = Assessment::where('id', $assessment->id)->lockForUpdate()->firstOrFail();

            if (in_array($locked->status, ['finalized', 'released'], true)) {
                abort(409, 'Penilaian sudah difinalisasi dan tidak dapat diubah lagi.');
            }

            $validCategories = [];
            foreach ($scoresByCategory as $category => $payload) {
                if (is_array($payload) && array_key_exists('score', $payload)) {
                    $validCategories[] = $category;
                }
            }

            $existingScores = empty($validCategories)
                ? collect()
                : AssessmentScore::where('assessment_id', $locked->id)
                    ->where('evaluator_role', $role)
                    ->whereIn('category', $validCategories)
                    ->get();

            $nextRevisionCount = 0;
            if ($existingScores->isNotEmpty()) {
                $maxRevision = (int) ($existingScores->max('revision_count') ?? 0);
                if ($maxRevision >= 1) {
                    abort(409, 'Batas revisi penilaian (maksimal 1 kali) sudah tercapai dan nilai telah terkunci.');
                }
                $nextRevisionCount = $maxRevision + 1;
            }

            foreach ($scoresByCategory as $category => $payload) {
                if (!is_array($payload) || !array_key_exists('score', $payload)) {
                    continue;
                }
                AssessmentScore::updateOrCreate(
                    [
                        'assessment_id' => $locked->id,
                        'category' => $category,
                        'evaluator_role' => $role,
                    ],
                    [
                        'score' => (int) $payload['score'],
                        'evaluator_id' => $evaluator->id,
                        'comment' => $payload['comment'] ?? null,
                        'revision_count' => $nextRevisionCount,
                        'submitted_at' => now(),
                    ]
                );
            }

            $locked->load('scores.evaluator');
            $summary = $this->computeFourTpSummary($locked);

            $updates = [];
            if ($locked->status === 'draft') {
                $updates['status'] = 'scoring';
            }
            if ($summary['complete_iduka'] && $summary['complete_guru'] && $summary['nilai_rata_rata'] !== null) {
                $updates['calculated_total'] = (int) round($summary['nilai_rata_rata']);
            }
            if (!empty($updates)) {
                $locked->update($updates);
            }

            return $locked->fresh([
                'placement.siswa.user',
                'placement.perusahaan',
                'placement.pklPeriod',
                'scheme',
                'scores.evaluator',
                'finalizer',
                'finalizations.actor',
            ]);
        });
    }

    public function finalizeNormal(Assessment $assessment, User $actor): Assessment
    {
        return DB::transaction(function () use ($assessment, $actor) {
            $locked = Assessment::where('id', $assessment->id)
                ->with(['scheme', 'scores.evaluator'])
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($locked->status, ['finalized', 'released'], true)) {
                abort(409, 'Penilaian sudah difinalisasi sebelumnya.');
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

            return $locked->fresh([
                'placement.siswa.user',
                'placement.perusahaan',
                'placement.pklPeriod',
                'scheme',
                'scores.evaluator',
                'finalizer',
                'finalizations.actor',
            ]);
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
            abort(409, 'Penilaian sudah difinalisasi sebelumnya.');
        }

        $assessment->loadMissing(['scheme', 'scores']);
        $maxScore = $assessment->scheme?->max_score ?? 100;
        $allowedScores = array_intersect_key($scoresByCategory, array_flip(self::INDUSTRY_CATEGORIES));

        foreach ($allowedScores as $category => $payload) {
            $scoreValue = (int) $payload['score'];
            if ($scoreValue < 0 || $scoreValue > $maxScore) {
                throw ValidationException::withMessages([
                    "scores.{$category}" => ["Nilai {$category} harus berada di antara 0 dan {$maxScore}."],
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
                    abort(409, 'Penilaian sudah difinalisasi sebelumnya.');
                }

                foreach ($allowedScores as $category => $payload) {
                    AssessmentScore::updateOrCreate(
                        [
                            'assessment_id' => $locked->id,
                            'category' => $category,
                            'evaluator_role' => 'mentor',
                        ],
                        [
                            'score' => (int) $payload['score'],
                            'evaluator_id' => $admin->id,
                            'comment' => $payload['comment'] ?? null,
                            'submitted_at' => now(),
                        ]
                    );
                }

                $locked->load('scores.evaluator');
                $summary = $this->computeFourTpSummary($locked);
                $total = $summary['nilai_rata_rata'] !== null
                    ? (int) round($summary['nilai_rata_rata'])
                    : $this->calculateWeightedTotal($locked);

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

                return $locked->fresh([
                    'placement.siswa.user',
                    'placement.perusahaan',
                    'placement.pklPeriod',
                    'scheme',
                    'scores.evaluator',
                    'finalizer',
                    'finalizations.actor',
                ]);
            });
        } catch (\Throwable $e) {
            $this->attachmentService->delete($attachment);
            throw $e;
        }
    }

    public function release(Assessment $assessment): Assessment
    {
        if ($assessment->status === 'released') {
            abort(409, 'Penilaian sudah dirilis ke siswa.');
        }

        if ($assessment->status !== 'finalized') {
            // Jika seluruh 4 TP sudah lengkap diisi Mentor & Guru, otomatis finalisasi sebelum rilis
            $assessment->loadMissing('scores.evaluator');
            $summary = $this->computeFourTpSummary($assessment);
            if ($summary['nilai_rata_rata'] !== null) {
                $assessment->update([
                    'status' => 'finalized',
                    'calculated_total' => (int) round($summary['nilai_rata_rata']),
                    'finalized_at' => now(),
                ]);
            } else {
                abort(409, 'Nilai IDUKA dan Guru Pembimbing harus lengkap sebelum dirilis ke siswa (atau gunakan Finalisasi Darurat).');
            }
        }

        $assessment->update(['status' => 'released']);

        return $assessment->fresh([
            'placement.siswa.user',
            'placement.perusahaan',
            'placement.pklPeriod',
            'scheme',
            'scores.evaluator',
            'finalizer',
            'finalizations.actor',
        ]);
    }

    public function computeFourTpSummary(Assessment $assessment): array
    {
        $scores = $assessment->scores;
        $rows = [];
        $tpAverages = [];
        $idukaScores = [];
        $guruScores = [];

        foreach (self::TP_CATEGORIES as $idx => $tpKey) {
            $idukaRow = $scores->first(function ($s) use ($tpKey) {
                $r = $s->evaluator_role ?? $s->evaluator?->role ?? 'mentor';
                return $s->category === $tpKey && in_array($r, ['mentor', 'admin'], true);
            });
            $guruRow = $scores->first(function ($s) use ($tpKey) {
                $r = $s->evaluator_role ?? $s->evaluator?->role ?? 'mentor';
                return $s->category === $tpKey && $r === 'guru';
            });

            $idukaVal = $idukaRow ? (int) $idukaRow->score : null;
            $guruVal = $guruRow ? (int) $guruRow->score : null;

            if ($idukaVal !== null) {
                $idukaScores[] = $idukaVal;
            }
            if ($guruVal !== null) {
                $guruScores[] = $guruVal;
            }

            $rataTp = null;
            if ($idukaVal !== null && $guruVal !== null) {
                $rataTp = round(($idukaVal + $guruVal) / 2, 1);
            } elseif ($idukaVal !== null) {
                $rataTp = (float) $idukaVal;
            } elseif ($guruVal !== null) {
                $rataTp = (float) $guruVal;
            }

            if ($rataTp !== null) {
                $tpAverages[] = $rataTp;
            }

            $rows[] = [
                'no' => $idx + 1,
                'key' => $tpKey,
                'iduka' => $idukaVal,
                'guru' => $guruVal,
                'rata_rata' => $rataTp,
                'deskripsi_iduka' => $idukaRow?->comment,
                'deskripsi_guru' => $guruRow?->comment,
                'deskripsi' => $idukaRow?->comment ?: ($guruRow?->comment ?: null),
            ];
        }

        // Fallback jika masih ada skor lama (technical / attitude)
        if (empty($tpAverages)) {
            $legacy = $scores->whereIn('category', ['technical', 'attitude', 'academic', 'report']);
            if ($legacy->isNotEmpty()) {
                $avg = round($legacy->avg('score'), 1);
                return [
                    'rows' => $rows,
                    'rata_iduka' => $avg,
                    'rata_guru' => null,
                    'nilai_rata_rata' => $avg,
                    'complete_iduka' => true,
                    'complete_guru' => false,
                ];
            }
        }

        return [
            'rows' => $rows,
            'rata_iduka' => count($idukaScores) ? round(array_sum($idukaScores) / count($idukaScores), 1) : null,
            'rata_guru' => count($guruScores) ? round(array_sum($guruScores) / count($guruScores), 1) : null,
            'nilai_rata_rata' => count($tpAverages) ? round(array_sum($tpAverages) / count($tpAverages), 1) : null,
            'complete_iduka' => count($idukaScores) === 4,
            'complete_guru' => count($guruScores) === 4,
        ];
    }

    public function calculateWeightedTotal(Assessment $assessment): int
    {
        $summary = $this->computeFourTpSummary($assessment);

        if ($summary['complete_iduka'] && $summary['complete_guru'] && $summary['nilai_rata_rata'] !== null) {
            return (int) round($summary['nilai_rata_rata']);
        }

        // Fallback kompatibilitas skema lama
        $scoresByCategory = $assessment->scores->keyBy('category');
        $missing = array_values(array_diff(self::REQUIRED_CATEGORIES, $scoresByCategory->keys()->all()));

        if (empty($missing)) {
            $scheme = $assessment->scheme;
            $totalWeight = ($scheme->weight_technical + $scheme->weight_attitude) ?: 100;
            $weightedSum =
                ($scoresByCategory['technical']->score * $scheme->weight_technical) +
                ($scoresByCategory['attitude']->score * $scheme->weight_attitude);
            return (int) round($weightedSum / $totalWeight);
        }

        abort(422, 'Penilaian belum lengkap. Nilai IDUKA (Mentor) dan Nilai Guru harus terisi untuk seluruh 4 Tujuan Pembelajaran.');
    }
}
