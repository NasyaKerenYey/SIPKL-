<?php

namespace App\Http\Controllers\Api\Mentor;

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
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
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
            return response()->json(['message' => 'Mentor profile not found'], 404);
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

        $before = $attendanceDay->toArray();

        $attendanceDay->update([
            'review_status' => $request->decision === 'validated' ? 'validated' : 'pending',
            'mentor_note' => $request->note,
            'reviewed_at' => now(),
        ]);

        $after = $attendanceDay->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'mentor.attendance.validated',
            AttendanceDay::class,
            $attendanceDay->id,
            $request->note,
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Attendance review submitted',
            'data' => new AttendanceDayResource($attendanceDay->fresh()),
        ], 200);
    }

    public function correct(CorrectAttendanceRequest $request, AttendanceDay $attendanceDay)
    {
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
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

        $before = $attendanceDay->toArray();

        $attendanceDay->update($data);

        $after = $attendanceDay->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'mentor.attendance.corrected',
            AttendanceDay::class,
            $attendanceDay->id,
            $request->reason,
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Attendance corrected',
            'data' => new AttendanceDayResource($attendanceDay->fresh()),
        ], 200);
    }
}
