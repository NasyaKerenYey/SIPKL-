<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreJournalRequest;
use App\Http\Requests\UpdateJournalRequest;
use App\Http\Resources\DailyJournalResource;
use App\Models\DailyJournal;
use App\Models\Placement;
use Illuminate\Http\Request;

class JournalController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'Anda belum memiliki penempatan PKL yang aktif.'], 404);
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
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'Anda belum memiliki penempatan PKL yang aktif.'], 404);
        }

        $period = $activePlacement->pklPeriod
            ?? \App\Models\PklPeriod::where('status', 'active')->orderByDesc('start_date')->first();
        $todayCheck = \Carbon\Carbon::today('Asia/Jakarta');
        if (!$period || $period->status !== 'active') {
            return response()->json(['message' => 'Periode PKL belum aktif. Pengisian jurnal belum dapat dilakukan.'], 422);
        }
        if ($period->start_date && $todayCheck->lt($period->start_date)) {
            $startLabel = $period->start_date->locale('id')->translatedFormat('d F Y');
            return response()->json(['message' => "Periode PKL {$period->name} belum dimulai (mulai {$startLabel}). Jurnal harian baru dapat diisi saat periode dimulai."], 422);
        }
        if ($period->end_date && $todayCheck->gt($period->end_date)) {
            return response()->json(['message' => "Periode PKL {$period->name} telah berakhir. Pengisian jurnal sudah ditutup."], 422);
        }

        $existing = DailyJournal::where('placement_id', $activePlacement->id)
            ->whereDate('local_date', $request->local_date)
            ->first();

        if ($existing) {
            return response()->json(['message' => 'Jurnal harian untuk tanggal ini sudah dibuat.'], 409);
        }

        $journal = DailyJournal::create([
            'placement_id' => $activePlacement->id,
            'local_date' => $request->local_date,
            'description' => $request->description,
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        return response()->json([
            'message' => 'Jurnal harian berhasil disimpan.',
            'data' => new DailyJournalResource($journal),
        ], 201);
    }

    public function show(Request $request, DailyJournal $journal)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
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
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement || $journal->placement_id !== $activePlacement->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($journal->status === 'approved') {
            return response()->json(['message' => 'Jurnal yang sudah disetujui tidak dapat diubah.'], 409);
        }

        $journal->update([
            'description' => $request->description,
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        return response()->json([
            'message' => 'Jurnal harian berhasil diperbarui.',
            'data' => new DailyJournalResource($journal->fresh()),
        ]);
    }
}
