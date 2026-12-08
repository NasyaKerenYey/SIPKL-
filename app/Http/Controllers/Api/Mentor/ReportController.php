<?php

namespace App\Http\Controllers\Api\Mentor;

use App\Http\Controllers\Controller;
use App\Models\MentorReport;
use App\Models\Placement;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $mentor = $request->user()->mentor;
        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $reports = MentorReport::with(['placement.siswa', 'placement.perusahaan', 'placement.teacher', 'teacher', 'mentor'])
            ->where('mentor_id', $mentor->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (MentorReport $r) => $r->toFrontendArray());

        return response()->json(['data' => $reports]);
    }

    public function store(Request $request)
    {
        $mentor = $request->user()->mentor;
        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $request->validate([
            'placement_id' => ['required', 'integer'],
            'jenis' => ['required', 'in:Masalah,Penghentian'],
            'uraian' => ['required', 'string', 'min:10', 'max:5000'],
        ]);

        $placement = Placement::with(['siswa', 'perusahaan', 'teacher'])
            ->where('id', $request->integer('placement_id'))
            ->where('mentor_id', $mentor->id)
            ->first();

        if (!$placement) {
            return response()->json(['message' => 'Kamu tidak punya akses ke siswa ini.'], 403);
        }

        if ($placement->status !== 'active') {
            return response()->json(['message' => 'Periode PKL siswa ini sudah selesai.'], 422);
        }

        $uraian = trim($request->input('uraian'));
        $report = MentorReport::create([
            'placement_id' => $placement->id,
            'mentor_id' => $mentor->id,
            'teacher_id' => $placement->teacher_id,
            'jenis' => $request->input('jenis'),
            'uraian' => $uraian,
            'status' => 'Baru',
            'timeline' => [[
                'waktu' => now()->toIso8601String(),
                'oleh' => 'Mentor',
                'tipe' => 'laporan',
                'teks' => $uraian,
            ]],
        ]);

        $report->load(['placement.siswa', 'placement.perusahaan', 'placement.teacher', 'teacher', 'mentor']);

        return response()->json([
            'message' => 'Laporan terkirim ke guru pembimbing.',
            'data' => $report->toFrontendArray(),
        ], 201);
    }

    public function sendAdditionalData(Request $request, MentorReport $report)
    {
        $mentor = $request->user()->mentor;
        if (!$mentor || $report->mentor_id !== $mentor->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($report->status !== 'Perlu data tambahan') {
            return response()->json(['message' => 'Data tambahan hanya bisa dikirim saat guru memintanya.'], 422);
        }

        $request->validate([
            'teks' => ['required', 'string', 'min:5', 'max:3000'],
        ]);

        $teks = trim($request->input('teks'));
        $timeline = is_array($report->timeline) ? $report->timeline : [];
        $timeline[] = [
            'waktu' => now()->toIso8601String(),
            'oleh' => 'Mentor',
            'tipe' => 'data_tambahan',
            'teks' => $teks,
        ];

        $report->update([
            'uraian' => $report->uraian . "\n[Data tambahan] " . $teks,
            'status' => 'Baru',
            'permintaan_data' => null,
            'catatan_guru' => null,
            'timeline' => $timeline,
        ]);

        $report->load(['placement.siswa', 'placement.perusahaan', 'placement.teacher', 'teacher', 'mentor']);

        return response()->json([
            'message' => 'Data tambahan terkirim ke guru.',
            'data' => $report->toFrontendArray(),
        ]);
    }
}
