<?php

namespace App\Http\Controllers\Api\Student;

use App\Helpers\GeoHelper;
use App\Http\Controllers\Controller;
use App\Http\Requests\CheckInRequest;
use App\Http\Requests\CheckOutRequest;
use App\Http\Resources\AttendanceDayResource;
use App\Models\AttendanceDay;
use App\Models\DailyJournal;
use App\Models\EarlyLeaveRequest;
use App\Models\LeaveRequest;
use App\Models\Placement;
use App\Services\AttachmentService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    public function __construct(private AttachmentService $attachmentService)
    {
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'No active placement found'], 404);
        }

        $attendances = AttendanceDay::where('placement_id', $activePlacement->id)
            ->orderBy('local_date', 'desc')
            ->paginate(30);

        return AttendanceDayResource::collection($attendances);
    }

    public function checkIn(CheckInRequest $request)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::with(['perusahaan'])->where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'No active placement found'], 404);
        }

        $company = $activePlacement->perusahaan;
        $today = Carbon::now()->format('Y-m-d');

        $existingAttendance = AttendanceDay::where('placement_id', $activePlacement->id)
            ->whereDate('local_date', $today)
            ->first();

        if ($existingAttendance) {
            return response()->json(['message' => 'Already checked in today'], 409);
        }

        $hasApprovedLeave = LeaveRequest::where('placement_id', $activePlacement->id)
            ->whereDate('local_date', $today)
            ->where('status', 'approved')
            ->exists();

        if ($hasApprovedLeave) {
            return response()->json(['message' => 'Cannot check in on an approved leave date'], 409);
        }

        $distance = GeoHelper::haversineDistance(
            $request->latitude,
            $request->longitude,
            (float) $company->latitude,
            (float) $company->longitude
        );

        $attachment = $this->attachmentService->store(
            $request->file('photo'),
            $user->id,
            AttendanceDay::class,
            null
        );

        $schedule = DB::table('company_work_schedules')
            ->where('perusahaan_id', $company->id)
            ->where('effective_from', '<=', $today)
            ->where(function ($q) use ($today) {
                $q->whereNull('effective_to')
                    ->orWhere('effective_to', '>=', $today);
            })
            ->first();

        $tz = $schedule?->timezone ?? 'Asia/Jakarta';
        $graceMins = $schedule?->grace_minutes ?? 15;
        $nowLocal = Carbon::now($tz);
        $dayOfWeek = $nowLocal->dayOfWeek;

        $scheduleDay = DB::table('company_schedule_days')
            ->where('perusahaan_schedule_id', $schedule?->id)
            ->where('day_of_week', $dayOfWeek)
            ->first();

        $checkInStatus = 'on_time';
        if ($scheduleDay && $scheduleDay->start_time) {
            $scheduledStart = Carbon::parse($nowLocal->format('Y-m-d') . ' ' . $scheduleDay->start_time, $tz);
            $graceEnd = $scheduledStart->copy()->addMinutes($graceMins);

            if ($nowLocal->greaterThan($graceEnd)) {
                $checkInStatus = 'late';
            }
        }

        $attendance = AttendanceDay::create([
            'placement_id' => $activePlacement->id,
            'local_date' => $today,
            'check_in_at' => now(),
            'check_in_lat' => $request->latitude,
            'check_in_lng' => $request->longitude,
            'check_in_distance' => $distance,
            'check_in_status' => $checkInStatus,
            'checkout_status' => 'pending',
            'daily_status' => 'present',
            'review_status' => $distance > ($company->radius_absensi ?? 100) ? 'pending' : 'validated',
            'evidence_id' => $attachment->id,
        ]);

        DB::table('attachments')
            ->where('id', $attachment->id)
            ->update(['ownable_id' => $attendance->id]);

        return response()->json([
            'message' => 'Check-in successful',
            'data' => new AttendanceDayResource($attendance),
        ], 201);
    }

    public function checkOut(CheckOutRequest $request, AttendanceDay $attendanceDay)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::with(['perusahaan'])->where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'No active placement found'], 404);
        }

        if ($attendanceDay->placement_id !== $activePlacement->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if (!$attendanceDay->check_in_at) {
            return response()->json(['message' => 'Cannot check out without check-in'], 409);
        }

        if ($attendanceDay->check_out_at) {
            return response()->json(['message' => 'Already checked out'], 409);
        }

        $company = $activePlacement->perusahaan;
        $today = Carbon::now()->format('Y-m-d');

        if ($attendanceDay->local_date->format('Y-m-d') !== $today) {
            return response()->json(['message' => 'Cannot check out for past dates'], 422);
        }

        $approvedEarlyLeave = EarlyLeaveRequest::where('placement_id', $attendanceDay->placement_id)
            ->whereDate('date', $attendanceDay->local_date->format('Y-m-d'))
            ->where('status', 'approved')
            ->first();

        if ($approvedEarlyLeave) {
            $hasJournal = DailyJournal::where('placement_id', $attendanceDay->placement_id)
                ->whereDate('local_date', $attendanceDay->local_date->format('Y-m-d'))
                ->exists();

            if (!$hasJournal) {
                return response()->json([
                    'message' => 'Daily journal for this date is required before early check-out',
                ], 409);
            }
        }

        $distance = GeoHelper::haversineDistance(
            $request->latitude,
            $request->longitude,
            (float) $company->latitude,
            (float) $company->longitude
        );

        $checkoutAttachment = $this->attachmentService->store(
            $request->file('photo'),
            $user->id,
            AttendanceDay::class,
            $attendanceDay->id
        );

        $schedule = DB::table('company_work_schedules')
            ->where('perusahaan_id', $company->id)
            ->where('effective_from', '<=', $today)
            ->where(function ($q) use ($today) {
                $q->whereNull('effective_to')
                    ->orWhere('effective_to', '>=', $today);
            })
            ->first();

        $dayOfWeek = Carbon::now()->dayOfWeek;
        $scheduleDay = DB::table('company_schedule_days')
            ->where('perusahaan_schedule_id', $schedule?->id)
            ->where('day_of_week', $dayOfWeek)
            ->first();

        $checkoutStatus = 'on_time';
        if (!$approvedEarlyLeave && $scheduleDay && $scheduleDay->end_time) {
            $scheduledEnd = Carbon::parse($scheduleDay->end_time);
            $now = Carbon::now();

            if ($now->greaterThan($scheduledEnd)) {
                $checkoutStatus = 'late_attend';
            }
        }

        $attendanceDay->update([
            'check_out_at' => now(),
            'check_out_lat' => $request->latitude,
            'check_out_lng' => $request->longitude,
            'check_out_distance' => $distance,
            'checkout_status' => $checkoutStatus,
        ]);

        return response()->json([
            'message' => 'Check-out successful',
            'data' => new AttendanceDayResource($attendanceDay->fresh()),
        ], 200);
    }
}
