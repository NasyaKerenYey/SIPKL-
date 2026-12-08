<?php

namespace App\Http\Controllers\Api\Company;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\BulkReviewJournalRequest;
use App\Http\Requests\ReviewJournalRequest;
use App\Http\Resources\DailyJournalResource;
use App\Models\DailyJournal;
use App\Models\JournalReview;
use App\Models\Placement;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class JournalController extends BaseController
{
    public function index(Request $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $query = DailyJournal::query()
            ->whereHas('placement', function ($q) use ($perusahaan) {
                $q->where('perusahaan_id', $perusahaan->id)
                    ->where('status', 'active');
            })
            ->with(['placement.siswa.user', 'reviewer', 'reviews']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('local_date')) {
            $query->whereDate('local_date', $request->local_date);
        }

        $journals = $query->orderBy('local_date', 'desc')->paginate(30);

        return DailyJournalResource::collection($journals);
    }

    public function review(ReviewJournalRequest $request, DailyJournal $journal)
    {
        $user = $request->user();
        $perusahaan = ($user->perusahaan ?? $user->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $placement = Placement::where('id', $journal->placement_id)
            ->where('perusahaan_id', $perusahaan->id)
            ->where('status', 'active')
            ->first();

        if (! $placement) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($journal->status === 'approved') {
            return response()->json(['message' => 'Jurnal sudah disetujui.'], 409);
        }

        $before = $journal->toArray();

        DB::transaction(function () use ($journal, $request, $user) {
            JournalReview::create([
                'journal_id' => $journal->id,
                'reviewer_id' => $user->id,
                'decision' => $request->decision,
                'comment' => $request->comment,
            ]);

            $journal->update([
                'status' => $request->decision === 'approved' ? 'approved' : 'revision_required',
                'verified_at' => $request->decision === 'approved' ? now() : null,
                'reviewed_by' => $user->id,
            ]);
        });

        $after = $journal->fresh(['reviewer', 'reviews'])->toArray();

        AuditService::log(
            $request->user()->id,
            'company.journal.reviewed',
            DailyJournal::class,
            $journal->id,
            $request->comment,
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Review jurnal berhasil disimpan.',
            'data' => new DailyJournalResource($journal->fresh(['reviewer', 'reviews'])),
        ]);
    }

    public function bulkReview(BulkReviewJournalRequest $request)
    {
        $user = $request->user();
        $perusahaan = ($user->perusahaan ?? $user->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $journals = DailyJournal::whereIn('id', $request->journal_ids)
            ->with('placement')
            ->get();

        $results = [];
        $successCount = 0;
        $failureCount = 0;

        DB::transaction(function () use ($journals, $perusahaan, $request, $user, &$results, &$successCount, &$failureCount) {
            foreach ($journals as $journal) {
                if ((int) $journal->placement->perusahaan_id !== (int) $perusahaan->id || $journal->placement->status !== 'active') {
                    $results[] = [
                        'journal_id' => $journal->id,
                        'success' => false,
                        'message' => 'Unauthorized atau penempatan tidak aktif',
                    ];
                    $failureCount++;
                    continue;
                }

                if ($journal->status === 'approved') {
                    $results[] = [
                        'journal_id' => $journal->id,
                        'success' => false,
                        'message' => 'Sudah disetujui',
                    ];
                    $failureCount++;
                    continue;
                }

                try {
                    JournalReview::create([
                        'journal_id' => $journal->id,
                        'reviewer_id' => $user->id,
                        'decision' => $request->decision,
                        'comment' => $request->comment,
                    ]);

                    $journal->update([
                        'status' => $request->decision === 'approved' ? 'approved' : 'revision_required',
                        'verified_at' => $request->decision === 'approved' ? now() : null,
                        'reviewed_by' => $user->id,
                    ]);

                    $results[] = [
                        'journal_id' => $journal->id,
                        'success' => true,
                        'message' => 'Berhasil direview',
                    ];
                    $successCount++;
                } catch (\Exception $e) {
                    $results[] = [
                        'journal_id' => $journal->id,
                        'success' => false,
                        'message' => 'Gagal memproses review',
                    ];
                    $failureCount++;
                }
            }
        });

        AuditService::log(
            $request->user()->id,
            'company.journal.bulk_reviewed',
            DailyJournal::class,
            $request->journal_ids[0] ?? 0,
            $request->comment ?? null,
            null,
            null,
            $request
        );

        return response()->json([
            'message' => "Bulk review selesai: {$successCount} berhasil, {$failureCount} gagal.",
            'data' => [
                'results' => $results,
                'summary' => [
                    'total' => count($journals),
                    'success' => $successCount,
                    'failure' => $failureCount,
                ],
            ],
        ]);
    }
}