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
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'Anda belum memiliki penempatan PKL yang aktif.'], 404);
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
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $activePlacement = Placement::with(['perusahaan'])->where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'Anda belum memiliki penempatan PKL yang aktif.'], 404);
        }

        $period = $activePlacement->pklPeriod
            ?? \App\Models\PklPeriod::where('status', 'active')->orderByDesc('start_date')->first();
        $todayCheck = Carbon::today('Asia/Jakarta');
        if (!$period || $period->status !== 'active') {
            return response()->json(['message' => 'Periode PKL belum aktif. Fitur absensi belum dapat digunakan.'], 422);
        }
        if ($period->start_date && $todayCheck->lt($period->start_date)) {
            $startLabel = $period->start_date->locale('id')->translatedFormat('d F Y');
            return response()->json(['message' => "Periode PKL {$period->name} belum dimulai (mulai {$startLabel}). Absensi baru dapat digunakan saat periode dimulai."], 422);
        }
        if ($period->end_date && $todayCheck->gt($period->end_date)) {
            return response()->json(['message' => "Periode PKL {$period->name} telah berakhir. Absensi sudah ditutup."], 422);
        }

        $company = $activePlacement->perusahaan;
        $schedule = DB::table('company_work_schedules')
            ->where('perusahaan_id', $company->id)
            ->where('effective_from', '<=', Carbon::now('Asia/Jakarta')->format('Y-m-d'))
            ->where(function ($q) {
                $todayWib = Carbon::now('Asia/Jakarta')->format('Y-m-d');
                $q->whereNull('effective_to')
                    ->orWhere('effective_to', '>=', $todayWib);
            })
            ->first();

        $tz = $schedule?->timezone ?? 'Asia/Jakarta';
        $nowLocal = Carbon::now($tz);
        $today = $nowLocal->format('Y-m-d');

        $existingAttendance = AttendanceDay::where('placement_id', $activePlacement->id)
            ->where('local_date', 'like', "{$today}%")
            ->first();

        if ($existingAttendance) {
            return response()->json(['message' => 'Already checked in today'], 409);
        }

        $hasApprovedLeave = LeaveRequest::where('placement_id', $activePlacement->id)
            ->where('local_date', 'like', "{$today}%")
            ->where('status', 'approved')
            ->exists();

        if ($hasApprovedLeave) {
            return response()->json(['message' => 'Tidak dapat melakukan presensi masuk pada tanggal izin yang telah disetujui.'], 409);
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

        $graceMins = $schedule?->grace_minutes ?? 15;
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

    public function checkOut(CheckOutRequest $request, ?AttendanceDay $attendanceDay = null)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $activePlacement = Placement::with(['perusahaan'])->where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'Anda belum memiliki penempatan PKL yang aktif.'], 404);
        }

        $company = $activePlacement->perusahaan;
        $schedule = DB::table('company_work_schedules')
            ->where('perusahaan_id', $company->id)
            ->where('effective_from', '<=', Carbon::now('Asia/Jakarta')->format('Y-m-d'))
            ->where(function ($q) {
                $todayWib = Carbon::now('Asia/Jakarta')->format('Y-m-d');
                $q->whereNull('effective_to')
                    ->orWhere('effective_to', '>=', $todayWib);
            })
            ->first();

        $tz = $schedule?->timezone ?? 'Asia/Jakarta';
        $nowLocal = Carbon::now($tz);
        $today = $nowLocal->format('Y-m-d');

        if (!$attendanceDay) {
            $attendanceDay = AttendanceDay::where('placement_id', $activePlacement->id)
                ->where('local_date', 'like', "{$today}%")
                ->first();
        }

        if ($attendanceDay) {
            if ($attendanceDay->placement_id !== $activePlacement->id) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }

            if ($attendanceDay->check_out_at) {
                return response()->json(['message' => 'Already checked out'], 409);
            }

            if ($attendanceDay->local_date->format('Y-m-d') !== $today) {
                return response()->json(['message' => 'Tidak dapat melakukan presensi pulang untuk tanggal yang sudah lewat.'], 422);
            }

            if ($attendanceDay->daily_status && $attendanceDay->daily_status !== 'present') {
                return response()->json(['message' => 'Tidak dapat melakukan presensi pulang pada hari izin atau hari tanpa presensi masuk.'], 409);
            }
        } else {
            $hasApprovedLeave = LeaveRequest::where('placement_id', $activePlacement->id)
                ->where('local_date', 'like', "{$today}%")
                ->where('status', 'approved')
                ->exists();

            if ($hasApprovedLeave) {
                return response()->json(['message' => 'Tidak dapat melakukan presensi pulang pada tanggal izin yang telah disetujui.'], 409);
            }
        }

        $approvedEarlyLeave = EarlyLeaveRequest::where('placement_id', $activePlacement->id)
            ->whereDate('date', $today)
            ->where('status', 'approved')
            ->first();

        if ($approvedEarlyLeave) {
            $hasJournal = DailyJournal::where('placement_id', $activePlacement->id)
                ->where('local_date', 'like', "{$today}%")
                ->exists();

            if (!$hasJournal) {
                return response()->json([
                    'message' => 'Isi jurnal harian untuk tanggal ini terlebih dahulu sebelum melakukan presensi pulang awal.',
                ], 409);
            }
        }

        $distance = GeoHelper::haversineDistance(
            $request->latitude,
            $request->longitude,
            (float) $company->latitude,
            (float) $company->longitude
        );

        $dayOfWeek = $nowLocal->dayOfWeek;
        $scheduleDay = DB::table('company_schedule_days')
            ->where('perusahaan_schedule_id', $schedule?->id)
            ->where('day_of_week', $dayOfWeek)
            ->first();

        $checkoutStatus = 'on_time';
        if (!$approvedEarlyLeave && $scheduleDay && $scheduleDay->end_time) {
            $scheduledEnd = Carbon::parse($nowLocal->format('Y-m-d') . ' ' . $scheduleDay->end_time, $tz);

            if ($nowLocal->greaterThan($scheduledEnd)) {
                $checkoutStatus = 'late_attend';
            }
        }

        if ($attendanceDay) {
            $this->attachmentService->store(
                $request->file('photo'),
                $user->id,
                AttendanceDay::class,
                $attendanceDay->id
            );

            $attendanceDay->update([
                'check_out_at' => now(),
                'check_out_lat' => $request->latitude,
                'check_out_lng' => $request->longitude,
                'check_out_distance' => $distance,
                'checkout_status' => $checkoutStatus,
            ]);
        } else {
            $checkoutAttachment = $this->attachmentService->store(
                $request->file('photo'),
                $user->id,
                AttendanceDay::class,
                null
            );

            $attendanceDay = AttendanceDay::create([
                'placement_id' => $activePlacement->id,
                'local_date' => $today,
                'check_in_at' => null,
                'check_in_lat' => null,
                'check_in_lng' => null,
                'check_in_distance' => null,
                'check_in_status' => null,
                'check_out_at' => now(),
                'check_out_lat' => $request->latitude,
                'check_out_lng' => $request->longitude,
                'check_out_distance' => $distance,
                'checkout_status' => $checkoutStatus,
                'daily_status' => 'present',
                'review_status' => 'pending',
                'evidence_id' => null,
            ]);

            DB::table('attachments')
                ->where('id', $checkoutAttachment->id)
                ->update(['ownable_id' => $attendanceDay->id]);
        }

        return response()->json([
            'message' => 'Check-out successful',
            'data' => new AttendanceDayResource($attendanceDay->fresh()),
        ], 200);
    }
}