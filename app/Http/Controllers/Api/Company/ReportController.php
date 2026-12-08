<?php

namespace App\Http\Controllers\Api\Company;

use App\Http\Controllers\Controller;
use App\Models\MentorReport;
use App\Models\Placement;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);
        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $reports = MentorReport::with(['placement.siswa', 'placement.perusahaan', 'placement.teacher', 'teacher', 'mentor'])
            ->where(function ($q) use ($perusahaan) {
                $q->where('perusahaan_id', $perusahaan->id)
                    ->orWhereHas('placement', fn ($p) => $p->where('perusahaan_id', $perusahaan->id));
            })
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (MentorReport $r) => $r->toFrontendArray());

        return response()->json(['data' => $reports]);
    }

    public function store(Request $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);
        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $request->validate([
            'placement_id' => ['required', 'integer'],
            'jenis' => ['required', 'in:Masalah,Penghentian'],
            'uraian' => ['required', 'string', 'min:10', 'max:5000'],
            'pelapor_nama' => ['nullable', 'string', 'max:255'],
        ]);

        $placement = Placement::with(['siswa', 'perusahaan', 'teacher'])
            ->where('id', $request->integer('placement_id'))
            ->where('perusahaan_id', $perusahaan->id)
            ->first();

        if (! $placement) {
            return response()->json(['message' => 'Perusahaan tidak memiliki akses ke siswa ini.'], 403);
        }

        if ($placement->status !== 'active') {
            return response()->json(['message' => 'Periode PKL siswa ini sudah selesai.'], 422);
        }

        $pelapor = trim((string) ($request->input('pelapor_nama') ?: ($placement->pembimbing_nama ?: ($perusahaan->pic_nama ?: $perusahaan->nama))));
        $uraian = trim($request->input('uraian'));

        $report = MentorReport::create([
            'perusahaan_id' => $perusahaan->id,
            'pelapor_nama' => $pelapor,
            'mentor_id' => $placement->mentor_id,
            'guru_id' => $placement->teacher_id,
            'penempatan_id' => $placement->id,
            'siswa_id' => $placement->siswa_id,
            'mentor_nama' => $pelapor,
            'jenis' => $request->input('jenis'),
            'uraian' => $uraian,
            'status' => 'Baru',
            'timeline' => [[
                'waktu' => now()->toIso8601String(),
                'oleh' => "Perusahaan ({$pelapor})",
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
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);
        $report->loadMissing('placement');

        if (! $perusahaan || ((int) $report->perusahaan_id !== (int) $perusahaan->id && (int) $report->placement?->perusahaan_id !== (int) $perusahaan->id)) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($report->status !== 'Perlu data tambahan') {
            return response()->json(['message' => 'Data tambahan hanya bisa dikirim saat guru memintanya.'], 422);
        }

        $request->validate([
            'teks' => ['required', 'string', 'min:5', 'max:3000'],
        ]);

        $teks = trim($request->input('teks'));
        $pelapor = $report->pelapor_nama ?: ($perusahaan->pic_nama ?: $perusahaan->nama);
        $timeline = is_array($report->timeline) ? $report->timeline : [];
        $timeline[] = [
            'waktu' => now()->toIso8601String(),
            'oleh' => "Perusahaan ({$pelapor})",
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
