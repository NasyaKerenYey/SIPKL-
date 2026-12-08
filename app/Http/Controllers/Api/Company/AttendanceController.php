<?php

namespace App\Http\Controllers\Api\Company;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\CorrectAttendanceRequest;
use App\Http\Resources\AttendanceDayResource;
use App\Models\AttendanceDay;
use App\Models\Placement;
use App\Services\AuditService;
use Illuminate\Http\Request;

class AttendanceController extends BaseController
{
    public function index(Request $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $query = AttendanceDay::query()
            ->whereHas('placement', function ($q) use ($perusahaan) {
                $q->where('perusahaan_id', $perusahaan->id)
                    ->where('status', 'active');
            })
            ->with(['placement.siswa.user', 'placement.perusahaan']);

        if ($request->filled('local_date')) {
            $query->where('local_date', $request->local_date);
        }

        if ($request->filled('review_status')) {
            $query->where('review_status', $request->review_status);
        }

        $attendances = $query->orderBy('local_date', 'desc')->paginate(30);

        return AttendanceDayResource::collection($attendances);
    }

    public function validate(Request $request, AttendanceDay $attendanceDay)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $placement = Placement::where('id', $attendanceDay->placement_id)
            ->where('perusahaan_id', $perusahaan->id)
            ->first();

        if (! $placement) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $request->validate([
            'decision' => ['required', 'in:validated,rejected'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $note = trim((string) ($request->note ?? ''));
        if ($request->decision === 'rejected') {
            $reason = $note !== '' ? $note : 'Bukti kehadiran ditolak pihak perusahaan.';
            $note = str_starts_with($reason, '[Ditolak]') ? $reason : "[Ditolak] {$reason}";
        }

        $before = $attendanceDay->toArray();

        $attendanceDay->update([
            'review_status' => $request->decision === 'validated' ? 'validated' : 'pending',
            'mentor_note' => $note !== '' ? $note : null,
            'reviewed_at' => now(),
        ]);

        $after = $attendanceDay->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'company.attendance.validated',
            AttendanceDay::class,
            $attendanceDay->id,
            $request->note,
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Validasi presensi berhasil disimpan.',
            'data' => new AttendanceDayResource($attendanceDay->fresh()),
        ], 200);
    }

    public function bulkValidate(Request $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $request->validate([
            'placement_id' => ['nullable', 'integer'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $query = AttendanceDay::query()
            ->whereHas('placement', function ($q) use ($perusahaan) {
                $q->where('perusahaan_id', $perusahaan->id)
                    ->where('status', 'active');
            })
            ->where('review_status', 'pending')
            ->where(function ($q) {
                $q->whereNull('mentor_note')
                    ->orWhere('mentor_note', 'not like', '[Ditolak]%');
            });

        if ($request->filled('placement_id')) {
            $query->where('placement_id', $request->integer('placement_id'));
        }

        $note = trim((string) ($request->input('note') ?? ''));
        $records = $query->get();
        $count = $records->count();

        foreach ($records as $record) {
            $record->update([
                'review_status' => 'validated',
                'mentor_note' => $note !== '' ? $note : $record->mentor_note,
                'reviewed_at' => now(),
            ]);
        }

        return response()->json([
            'message' => "{$count} data presensi berhasil divalidasi.",
            'validated_count' => $count,
        ], 200);
    }

    public function correct(CorrectAttendanceRequest $request, AttendanceDay $attendanceDay)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $placement = Placement::where('id', $attendanceDay->placement_id)
            ->where('perusahaan_id', $perusahaan->id)
            ->first();

        if (! $placement) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $data = [
            'review_status' => 'corrected',
            'mentor_note' => $request->reason,
            'corrected_at' => now(),
        ];

        if ($request->has('check_in_status')) {
            $data['check_in_status'] = $request->check_in_status;
        }
        if ($request->has('checkout_status')) {
            $data['checkout_status'] = $request->checkout_status;
        }
        if ($request->has('daily_status')) {
            $data['daily_status'] = $request->daily_status;
        }

        $before = $attendanceDay->toArray();
        $attendanceDay->update($data);
        $after = $attendanceDay->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'company.attendance.corrected',
            AttendanceDay::class,
            $attendanceDay->id,
            $request->reason,
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Data presensi berhasil dikoreksi.',
            'data' => new AttendanceDayResource($attendanceDay->fresh()),
        ], 200);
    }
}