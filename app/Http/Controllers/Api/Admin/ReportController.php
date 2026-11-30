<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\MentorReport;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $reports = MentorReport::with(['placement.siswa', 'placement.perusahaan', 'placement.teacher', 'teacher', 'mentor'])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (MentorReport $r) => $r->toFrontendArray());

        return response()->json(['data' => $reports]);
    }

    public function decide(Request $request, MentorReport $report)
    {
        $request->validate([
            'decision' => ['required', 'in:approved,rejected,resolved'],
            'catatan_admin' => ['nullable', 'string', 'max:2000'],
        ]);

        $statusMap = [
            'approved' => 'Disetujui admin',
            'rejected' => 'Ditolak admin',
            'resolved' => 'Selesai',
        ];

        $newStatus = $statusMap[$request->input('decision')];
        $catatan = trim((string) ($request->input('catatan_admin') ?? ''));

        $timeline = is_array($report->timeline) ? $report->timeline : [];
        $timeline[] = [
            'waktu' => now()->toIso8601String(),
            'oleh' => 'Admin',
            'tipe' => 'keputusan_admin',
            'teks' => $catatan !== '' ? "{$newStatus}: {$catatan}" : $newStatus,
        ];

        $report->update([
            'status' => $newStatus,
            'catatan_admin' => $catatan !== '' ? $catatan : null,
            'decided_by' => $request->user()->id,
            'decided_at' => now(),
            'timeline' => $timeline,
        ]);

        $report->load(['placement.siswa', 'placement.perusahaan', 'placement.teacher', 'teacher', 'mentor']);

        return response()->json(['data' => $report->toFrontendArray()]);
    }
}
