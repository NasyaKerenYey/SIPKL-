<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreJournalRequest;
use App\Http\Requests\UpdateJournalRequest;
use App\Http\Resources\DailyJournalResource;
use App\Models\DailyJournal;
use App\Models\Placement;
use App\Services\AuditService;
use Illuminate\Http\Request;

class JournalController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'No active placement found'], 404);
        }

        $journals = DailyJournal::where('placement_id', $activePlacement->id)
            ->with(['reviewer', 'reviews'])
            ->orderBy('local_date', 'desc')
            ->paginate(30);

        return DailyJournalResource::collection($journals);
    }

    public function store(StoreJournalRequest $request)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'No active placement found'], 404);
        }

        $existing = DailyJournal::where('placement_id', $activePlacement->id)
            ->whereDate('local_date', $request->local_date)
            ->first();

        if ($existing) {
            return response()->json(['message' => 'Journal for this date already exists'], 409);
        }

        $journal = DailyJournal::create([
            'placement_id' => $activePlacement->id,
            'local_date' => $request->local_date,
            'description' => $request->description,
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        AuditService::log(
            $user->id,
            'student.journal.created',
            DailyJournal::class,
            $journal->id,
            null,
            null,
            $this->sanitizeForAudit($journal->toArray()),
            $request
        );

        return response()->json([
            'message' => 'Journal created successfully',
            'data' => new DailyJournalResource($journal),
        ], 201);
    }

    public function show(Request $request, DailyJournal $journal)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement || $journal->placement_id !== $activePlacement->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $journal->load(['reviewer', 'reviews']);

        return response()->json([
            'data' => new DailyJournalResource($journal),
        ]);
    }

    public function update(UpdateJournalRequest $request, DailyJournal $journal)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement || $journal->placement_id !== $activePlacement->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($journal->status === 'approved') {
            return response()->json(['message' => 'Cannot edit approved journal'], 409);
        }

        $before = $this->sanitizeForAudit($journal->toArray());

        $journal->update([
            'description' => $request->description,
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        AuditService::log(
            $user->id,
            'student.journal.updated',
            DailyJournal::class,
            $journal->id,
            null,
            $before,
            $this->sanitizeForAudit($journal->fresh()->toArray()),
            $request
        );

        return response()->json([
            'message' => 'Journal updated successfully',
            'data' => new DailyJournalResource($journal->fresh()),
        ]);
    }

    protected function sanitizeForAudit(array $data): array
    {
        $sensitiveKeys = [
            'password', 'remember_token', 'activation_token', 'nisn', 'nip', 'nuptk', 'nik',
            'check_in_lat', 'check_in_lng', 'check_out_lat', 'check_out_lng', 'latitude', 'longitude',
        ];

        foreach ($sensitiveKeys as $key) {
            if (isset($data[$key])) {
                $data[$key] = '[REDACTED]';
            }
        }

        return $data;
    }
}
