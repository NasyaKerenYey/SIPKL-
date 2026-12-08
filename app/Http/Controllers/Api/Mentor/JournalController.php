<?php

namespace App\Http\Controllers\Api\Mentor;

use App\Http\Controllers\Controller;
use App\Http\Requests\BulkReviewJournalRequest;
use App\Http\Requests\ReviewJournalRequest;
use App\Http\Resources\DailyJournalResource;
use App\Models\DailyJournal;
use App\Models\JournalReview;
use App\Models\Placement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class JournalController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $query = DailyJournal::query()
            ->whereHas('placement', function ($q) use ($mentor) {
                $q->where('mentor_id', $mentor->id)
                    ->where('status', 'active');
            })
            ->with(['placement.siswa.user', 'reviewer', 'reviews']);

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('local_date')) {
            $query->whereDate('local_date', $request->local_date);
        }

        $journals = $query->orderBy('local_date', 'desc')
            ->paginate(30);

        return DailyJournalResource::collection($journals);
    }

    public function review(ReviewJournalRequest $request, DailyJournal $journal)
    {
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $placement = Placement::where('id', $journal->placement_id)
            ->where('mentor_id', $mentor->id)
            ->where('status', 'active')
            ->first();

        if (!$placement) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($journal->status === 'approved') {
            return response()->json(['message' => 'Jurnal harian ini sudah disetujui sebelumnya.'], 409);
        }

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

        return response()->json([
            'message' => 'Tinjauan jurnal berhasil disimpan.',
            'data' => new DailyJournalResource($journal->fresh(['reviewer', 'reviews'])),
        ]);
    }

    public function bulkReview(BulkReviewJournalRequest $request)
    {
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $journals = DailyJournal::whereIn('id', $request->journal_ids)
            ->with('placement')
            ->get();

        $results = [];
        $successCount = 0;
        $failureCount = 0;

        DB::transaction(function () use ($journals, $mentor, $request, $user, &$results, &$successCount, &$failureCount) {
            foreach ($journals as $journal) {
                if ($journal->placement->mentor_id !== $mentor->id || $journal->placement->status !== 'active') {
                    $results[] = [
                        'journal_id' => $journal->id,
                        'success' => false,
                        'message' => 'Penempatan siswa tidak aktif atau bukan bimbingan Anda.',
                    ];
                    $failureCount++;
                    continue;
                }

                if ($journal->status === 'approved') {
                    $results[] = [
                        'journal_id' => $journal->id,
                        'success' => false,
                        'message' => 'Sudah disetujui sebelumnya.',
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
                        'message' => 'Reviewed successfully',
                    ];
                    $successCount++;
                } catch (\Exception $e) {
                    $results[] = [
                        'journal_id' => $journal->id,
                        'success' => false,
                        'message' => 'Gagal memproses tinjauan jurnal.',
                    ];
                    $failureCount++;
                }
            }
        });

        return response()->json([
            'message' => "Tinjauan massal selesai: {$successCount} berhasil, {$failureCount} gagal.",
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
