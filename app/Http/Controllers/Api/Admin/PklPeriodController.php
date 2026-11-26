<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\PklPeriodResource;
use App\Models\AttendanceDay;
use App\Models\DailyJournal;
use App\Models\PklPeriod;
use App\Models\Placement;
use App\Models\PlacementAssignment;
use App\Models\User;
use App\Services\AuditLogger;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PklPeriodController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahId =$this->userSchoolId($request);$query = PklPeriod::withCount([
            'placements',
            'placements as active_placements_count' => fn ($q) =>$q->where('status', 'active'),
        ])->orderByDesc('start_date');

        if ($sekolahId) {
            $query->where('sekolah_id',$sekolahId);
        }
        $periods =$query->paginate(15);

        $items =$periods->getCollection()->map(function (PklPeriod $period) {$base = (new PklPeriodResource($period))->toArray(request());$retentionUntil = $period->end_date ? $period->end_date->copy()->addYears(2)->toDateString() : null;
            return array_merge($base, [
                'placements_count' => (int) ($period->placements_count ?? 0),
                'active_placements_count' => (int) ($period->active_placements_count ?? 0),
                'retention_until' => $retentionUntil,
                'is_expired_retention' => $retentionUntil ? Carbon::parse($retentionUntil)->isPast() : false,
            ]);
        });

        return $this->paginateResponse($items, [
            'current_page' => $periods->currentPage(),
            'last_page' => $periods->lastPage(),
            'per_page' => $periods->perPage(),
            'total' => $periods->total(),
        ]);
    }

    public function store(Request $request)
    {
        $sekolahId = $this->userSchoolId($request) ?? \App\Models\Sekolah::query()->value('id');

        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'status' => ['required', 'in:active,inactive,completed'],
        ];

        if (!$sekolahId) {$rules['sekolah_id'] = ['required', 'exists:sekolahs,id'];
        }

        $validated = $request->validate($rules);

        $period = PklPeriod::create([
            'sekolah_id' => $sekolahId ?? $validated['sekolah_id'],
            'name' => $validated['name'],
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'],
            'status' => $validated['status'],
        ]);

        AuditLogger::record(
            $request->user(),
            'period.created',
            "Membuat periode PKL baru: {$period->name}.",
            $period,$period->name,
            ['start_date' => $period->start_date?->toDateString(), 'end_date' => $period->end_date?->toDateString()],$request
        );

        return $this->successResponse(new PklPeriodResource($period), 'Periode PKL berhasil dibuat', 201);
    }

    public function show(PklPeriod $period)
    {
        return $this->successResponse(new PklPeriodResource($period));
    }

    public function update(Request $request, PklPeriod$period)
    {
        $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'start_date' => ['sometimes', 'date'],
            'end_date' => ['sometimes', 'date', 'after:start_date'],
            'status' => ['sometimes', 'in:active,inactive,completed'],
        ]);

        $period->update($request->only(['name', 'start_date', 'end_date', 'status']));

        return $this->successResponse(new PklPeriodResource($period), 'Periode PKL berhasil diperbarui');
    }

    public function destroy(PklPeriod $period)
    {
        $period->delete();

        return $this->successResponse(null, 'Periode PKL berhasil dihapus');
    }

    /**
     * Poin 7: Tutup Periode PKL & Nonaktifkan Akun Siswa Angkatan Tersebut Secara Massal
     * (Non-Deletion Policy: seluruh riwayat penempatan, absensi, jurnal & nilai tetap tersimpan maksimal 2 tahun).
     */
    public function closeAndDeactivate(Request $request, PklPeriod$period)
    {
        $endDate = $period->end_date ? $period->end_date->toDateString() : now()->toDateString();

        $summary = DB::transaction(function () use ($period,$endDate, $request) {$period->update(['status' => 'completed']);

            $activePlacementIds = Placement::where('pkl_period_id',$period->id)
                ->where('status', 'active')
                ->pluck('id');

            $completedPlacementsCount = 0;
            if ($activePlacementIds->isNotEmpty()) {
                $completedPlacementsCount = Placement::whereIn('id',$activePlacementIds)->update([
                    'status' => 'completed',
                    'end_date' => $endDate,
                    'reason' => "Periode PKL {$period->name} selesai (penutupan massal oleh Admin).",
                ]);

                PlacementAssignment::whereIn('placement_id', $activePlacementIds)
                    ->whereNull('end_date')
                    ->update(['end_date' => $endDate]);
            }

            // Ambil semua siswa yang tergabung pada periode ini
            $periodSiswaIds = Placement::where('pkl_period_id',$period->id)
                ->pluck('siswa_id')
                ->unique();

            // Kecualikan siswa yang masih memiliki penempatan aktif di periode lain (misal beda gelombang kelas 11 vs 12)
            $stillActiveElsewhereSiswaIds = Placement::whereIn('siswa_id',$periodSiswaIds)
                ->where('pkl_period_id', '!=', $period->id)
                ->where('status', 'active')
                ->pluck('siswa_id')
                ->unique();

            $targetSiswaIds = $periodSiswaIds->diff($stillActiveElsewhereSiswaIds);

            $targetUsers = User::where('role', 'siswa')
                ->where('is_active', true)
                ->whereHas('siswa', fn ($q) => $q->whereIn('id',$targetSiswaIds))
                ->get();

            $deactivatedCount = 0;
            foreach ($targetUsers as $studentUser) {$studentUser->update(['is_active' => false]);
                $studentUser->tokens()->delete();$deactivatedCount++;
            }

            $retentionUntil = Carbon::parse($endDate)->addYears(2)->toDateString();

            AuditLogger::record(
                $request->user(),
                'period.closed_and_deactivated',
                "Menutup periode {$period->name}: {$completedPlacementsCount} penempatan diselesaikan, {$deactivatedCount} akun siswa dinonaktifkan (riwayat disimpan s/d {$retentionUntil}).",
                $period,$period->name,
                [
                    'completed_placements' => $completedPlacementsCount,
                    'deactivated_students' => $deactivatedCount,
                    'skipped_active_elsewhere' => $stillActiveElsewhereSiswaIds->count(),
                    'retention_until' => $retentionUntil,
                ],
                $request
            );

            return [
                'period_id' => $period->id,
                'period_name' => $period->name,
                'completed_placements' => $completedPlacementsCount,
                'deactivated_students' => $deactivatedCount,
                'skipped_active_elsewhere' => $stillActiveElsewhereSiswaIds->count(),
                'retention_until' => $retentionUntil,
            ];
        });

        return $this->successResponse($summary,
            "Periode {$period->name} ditutup. {$summary['deactivated_students']} akun siswa dinonaktifkan dan riwayat datanya diarsipkan hingga {$summary['retention_until']}."
        );
    }

    /**
     * Poin 7: Unduh Rekap Arsip Periode PKL dalam format CSV.
     */
    public function exportCsv(PklPeriod $period)
    {
        $placements = Placement::with([
            'siswa.user',
            'perusahaan',
            'teacher.user',
            'mentor.user',
            'assessment',
        ])
            ->where('pkl_period_id', $period->id)
            ->orderBy('id')
            ->get();

        $retentionUntil = $period->end_date ? $period->end_date->copy()->addYears(2)->toDateString() : '-';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="arsip_pkl_' . preg_replace('/[^a-zA-Z0-9_-]+/', '_', strtolower($period->name)) . '.csv"',
        ];

        $callback = function () use ($placements,$period, $retentionUntil) {$out = fopen('php://output', 'w');
            // UTF-8 BOM agar Excel langsung membaca karakter dengan benar
            fwrite($out, "\xEF\xBB\xBF");

            fputcsv($out, [
                'No',
                'Periode PKL',
                'Nama Siswa',
                'NISN',
                'Email Belajar.id',
                'Kelas',
                'Jurusan',
                'Perusahaan (DUDI)',
                'Guru Pembimbing',
                'Mentor Industri',
                'Tanggal Mulai',
                'Tanggal Selesai',
                'Status Penempatan',
                'Hadir',
                'Izin/Sakit',
                'Alpa',
                'Jurnal Terverifikasi',
                'Nilai Akhir',
                'Status Akun Siswa',
                'Batas Simpan Arsip (2 Tahun)',
            ]);

            foreach ($placements as $idx =>$p) {
                $present = AttendanceDay::where('placement_id',$p->id)->where('daily_status', 'present')->count();
                $leave = AttendanceDay::where('placement_id',$p->id)->where('daily_status', 'leave')->count();
                $absent = AttendanceDay::where('placement_id',$p->id)->where('daily_status', 'absent')->count();
                $verifiedJournals = DailyJournal::where('placement_id',$p->id)->where('status', 'verified')->count();

                $studentUser =$p->siswa?->user;
                fputcsv($out, [$idx + 1,
                    $period->name,$studentUser?->name ?? '-',
                    $p->siswa?->nisn ?? $p->siswa?->nis ?? '-',
                    $studentUser?->email ?? '-',
                    $p->siswa?->kelas ?? '-',
                    $p->siswa?->jurusan ?? '-',
                    $p->perusahaan?->nama ?? '-',
                    $p->teacher?->user?->name ?? '-',
                    $p->mentor?->user?->name ?? '-',
                    $p->start_date?->toDateString() ?? '-',$p->end_date?->toDateString() ?? '-',
                    $p->status,$present,
                    $leave,$absent,
                    $verifiedJournals,$p->assessment?->calculated_total ?? '-',
                    $studentUser?->is_active ? 'Aktif' : 'Nonaktif (Arsip)',
                    $retentionUntil,
                ]);
            }

            fclose($out);
        };

        return response()->stream($callback, 200,$headers);
    }
}
