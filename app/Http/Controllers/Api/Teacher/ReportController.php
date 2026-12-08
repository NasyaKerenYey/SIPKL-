<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Models\MentorReport;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $guru = $request->user()->guru;
        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $reports = MentorReport::with(['placement.siswa', 'placement.perusahaan', 'placement.teacher', 'teacher', 'mentor'])
            ->where(function ($q) use ($guru) {
                $q->where('teacher_id', $guru->id)
                    ->orWhereHas('placement', fn ($pq) => $pq->where('teacher_id', $guru->id));
            })
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (MentorReport $r) => $r->toFrontendArray());

        return response()->json(['data' => $reports]);
    }

    public function requestAdditionalData(Request $request, MentorReport $report)
    {
        $guru = $request->user()->guru;
        if (!$guru || ($report->teacher_id !== $guru->id && $report->placement?->teacher_id !== $guru->id)) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($report->status !== 'Baru') {
            return response()->json(['message' => 'Data tambahan hanya bisa diminta saat laporan berstatus Baru.'], 422);
        }

        $request->validate([
            'pertanyaan' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $pertanyaan = trim($request->input('pertanyaan'));
        $timeline = is_array($report->timeline) ? $report->timeline : [];
        $timeline[] = [
            'waktu' => now()->toIso8601String(),
            'oleh' => 'Guru',
            'tipe' => 'minta_data',
            'teks' => "Meminta data tambahan: {$pertanyaan}",
        ];

        $report->update([
            'status' => 'Perlu data tambahan',
            'permintaan_data' => $pertanyaan,
            'catatan_guru' => $pertanyaan,
            'timeline' => $timeline,
        ]);

        $report->load(['placement.siswa', 'placement.perusahaan', 'placement.teacher', 'teacher', 'mentor']);

        return response()->json(['data' => $report->toFrontendArray()]);
    }

    public function forwardToAdmin(Request $request, MentorReport $report)
    {
        $guru = $request->user()->guru;
        if (!$guru || ($report->teacher_id !== $guru->id && $report->placement?->teacher_id !== $guru->id)) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($report->status !== 'Baru') {
            return response()->json(['message' => 'Hanya laporan berstatus Baru yang bisa diteruskan ke admin.'], 422);
        }

        $request->validate([
            'rekomendasi' => ['required', 'string', 'max:50'],
            'catatan' => ['required', 'string', 'min:10', 'max:3000'],
        ]);

        $catatan = trim($request->input('catatan'));
        $rekom = $request->input('rekomendasi');
        $timeline = is_array($report->timeline) ? $report->timeline : [];

        $hasHubungi = collect($timeline)->contains(fn ($item) => ($item['tipe'] ?? '') === 'hubungi_siswa');
        if (!$hasHubungi) {
            $timeline[] = [
                'waktu' => now()->toIso8601String(),
                'oleh' => 'Guru',
                'tipe' => 'hubungi_siswa',
                'teks' => $catatan,
            ];
        }

        $timeline[] = [
            'waktu' => now()->toIso8601String(),
            'oleh' => 'Guru',
            'tipe' => 'rekomendasi',
            'teks' => "Rekomendasi: {$rekom}. Diteruskan ke admin.",
        ];

        $report->update([
            'status' => 'Menunggu admin',
            'catatan_guru' => $catatan,
            'rekomendasi_jenis' => $rekom,
            'rekomendasi_catatan' => $catatan,
            'timeline' => $timeline,
        ]);

        $report->load(['placement.siswa', 'placement.perusahaan', 'placement.teacher', 'teacher', 'mentor']);

        return response()->json(['data' => $report->toFrontendArray()]);
    }
}
