<?php

namespace App\Http\Controllers\Api\Company;

use App\Http\Controllers\Controller;
use App\Http\Resources\PlacementResource;
use App\Models\Placement;
use Illuminate\Http\Request;

class PlacementController extends Controller
{
    public function index(Request $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $placements = Placement::where('perusahaan_id', $perusahaan->id)
            ->with([
                'siswa.user',
                'perusahaan',
                'teacher.user',
                'pklPeriod',
                'attendanceDays',
                'journals',
            ])
            ->orderByDesc('id')
            ->get();

        return PlacementResource::collection($placements);
    }

    public function updateSupervisor(Request $request, Placement $placement)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan || (int) $placement->perusahaan_id !== (int) $perusahaan->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'pembimbing_nama' => ['nullable', 'string', 'max:255'],
            'pembimbing_jabatan' => ['nullable', 'string', 'max:255'],
        ]);

        $placement->update([
            'pembimbing_nama' => $validated['pembimbing_nama'] ?? null,
            'pembimbing_jabatan' => $validated['pembimbing_jabatan'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Nama pembimbing lapangan siswa berhasil diperbarui.',
            'data' => new PlacementResource($placement->fresh(['siswa.user', 'perusahaan', 'teacher.user', 'pklPeriod'])),
        ]);
    }
}