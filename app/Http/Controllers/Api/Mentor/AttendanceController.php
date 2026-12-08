<?php

namespace App\Http\Controllers\Api\Mentor;

use App\Http\Controllers\Controller;
use App\Http\Requests\CorrectAttendanceRequest;
use App\Http\Resources\AttendanceDayResource;
use App\Models\AttendanceDay;
use App\Models\Placement;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $query = AttendanceDay::query()
            ->whereHas('placement', function ($q) use ($mentor) {
                $q->where('mentor_id', $mentor->id)
                    ->where('status', 'active');
            })
            ->with(['placement.siswa.user', 'placement.perusahaan']);

        if ($request->has('local_date')) {
            $query->where('local_date', $request->local_date);
        }

        if ($request->has('review_status')) {
            $query->where('review_status', $request->review_status);
        }

        $attendances = $query->orderBy('local_date', 'desc')
            ->paginate(30);

        return AttendanceDayResource::collection($attendances);
    }

    public function validate(Request $request, AttendanceDay $attendanceDay)
    {
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $placement = Placement::where('id', $attendanceDay->placement_id)
            ->where('mentor_id', $mentor->id)
            ->first();

        if (!$placement) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $request->validate([
            'decision' => ['required', 'in:validated,rejected'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $note = trim((string) ($request->note ?? ''));
        if ($request->decision === 'rejected') {
            $reason = $note !== '' ? $note : 'Bukti kehadiran ditolak mentor.';
            $note = str_starts_with($reason, '[Ditolak]') ? $reason : "[Ditolak] {$reason}";
        }

        $attendanceDay->update([
            'review_status' => $request->decision === 'validated' ? 'validated' : 'pending',
            'mentor_note' => $note !== '' ? $note : null,
            'reviewed_at' => now(),
        ]);

        return response()->json([
            'message' => 'Verifikasi presensi berhasil disimpan.',
            'data' => new AttendanceDayResource($attendanceDay->fresh()),
        ], 200);
    }

    public function bulkValidate(Request $request)
    {
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $request->validate([
            'placement_id' => ['nullable', 'integer'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $query = AttendanceDay::query()
            ->whereHas('placement', function ($q) use ($mentor) {
                $q->where('mentor_id', $mentor->id)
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
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $placement = Placement::where('id', $attendanceDay->placement_id)
            ->where('mentor_id', $mentor->id)
            ->first();

        if (!$placement) {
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

        $attendanceDay->update($data);

        return response()->json([
            'message' => 'Koreksi presensi berhasil disimpan.',
            'data' => new AttendanceDayResource($attendanceDay->fresh()),
        ], 200);
    }
}
