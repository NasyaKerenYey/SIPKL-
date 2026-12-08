<?php

namespace App\Services;

use App\Models\Attachment;
use App\Models\AttendanceDay;
use App\Models\EarlyLeaveRequest;
use App\Models\LeaveRequest;
use App\Models\Placement;
use App\Models\User;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LeaveService
{
    public function __construct(
        private AttachmentService $attachmentService,
        private ScheduleService $scheduleService
    ) {
    }

    /**
     * @return array<int, LeaveRequest>
     */
    public function submitLeaveRequest(
        Placement $placement,
        User $studentUser,
        array $data,
        UploadedFile $evidenceFile
    ): array {
        $placement->loadMissing('pklPeriod');

        $dates = $this->expandDates($data);
        $this->validateDatesWithinPlacement($placement, $dates);

        $hasOverlap = LeaveRequest::where('placement_id', $placement->id)
            ->whereIn('status', ['pending', 'approved'])
            ->where(function ($q) use ($dates) {
                foreach ($dates as $date) {
                    $q->orWhereDate('local_date', $date);
                }
            })
            ->exists();

        if ($hasOverlap) {
            throw ValidationException::withMessages([
                'local_date' => ['Leave request overlaps with an existing pending or approved leave date.'],
            ]);
        }

        $hasAttendanceConflict = AttendanceDay::where('placement_id', $placement->id)
            ->whereIn('daily_status', ['present', 'leave'])
            ->where(function ($q) use ($dates) {
                foreach ($dates as $date) {
                    $q->orWhereDate('local_date', $date);
                }
            })
            ->exists();

        if ($hasAttendanceConflict) {
            abort(409, 'Data presensi atau izin yang disetujui sudah tercatat pada salah satu atau beberapa tanggal yang dipilih.');
        }

        $attachment = $this->attachmentService->store(
            $evidenceFile,
            $studentUser->id,
            LeaveRequest::class,
            null
        );

        try {
            return DB::transaction(function () use ($placement, $dates, $data, $attachment) {
                $created = [];

                foreach ($dates as $dateString) {
                    $created[] = LeaveRequest::create([
                        'placement_id' => $placement->id,
                        'local_date' => $dateString,
                        'category' => $data['category'],
                        'reason' => $data['reason'],
                        'evidence_id' => $attachment->id,
                        'status' => 'pending',
                    ]);
                }

                $attachment->update(['ownable_id' => $created[0]->id]);

                return array_map(
                    fn (LeaveRequest $leave) => $leave->load(['evidence', 'decisionBy']),
                    $created
                );
            });
        } catch (\Throwable $e) {
            $this->attachmentService->delete($attachment);
            throw $e;
        }
    }

    public function cancelLeaveRequest(LeaveRequest $leaveRequest): void
    {
        $attachmentToDelete = null;

        DB::transaction(function () use ($leaveRequest, &$attachmentToDelete) {
            $locked = LeaveRequest::where('id', $leaveRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== 'pending') {
                abort(409, 'Pengajuan izin yang sudah diputuskan tidak dapat dibatalkan.');
            }

            $evidenceId = $locked->evidence_id;
            $deletedId = $locked->id;
            $locked->delete();

            if ($evidenceId) {
                $remaining = LeaveRequest::where('evidence_id', $evidenceId)->first();
                if ($remaining) {
                    $attachment = Attachment::find($evidenceId);
                    if ($attachment && $attachment->ownable_type === LeaveRequest::class && (int) $attachment->ownable_id === $deletedId) {
                        $attachment->update(['ownable_id' => $remaining->id]);
                    }
                } else {
                    $attachmentToDelete = Attachment::find($evidenceId);
                }
            }
        });

        if ($attachmentToDelete) {
            $this->attachmentService->delete($attachmentToDelete);
        }
    }

    public function decideLeaveRequest(
        LeaveRequest $leaveRequest,
        User $mentorUser,
        string $decision,
        string $decisionReason
    ): LeaveRequest {
        return DB::transaction(function () use ($leaveRequest, $mentorUser, $decision, $decisionReason) {
            $locked = LeaveRequest::where('id', $leaveRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== 'pending') {
                abort(409, 'Pengajuan izin ini sudah diputuskan sebelumnya.');
            }

            $locked->update([
                'status' => $decision,
                'decision_at' => now(),
                'decision_by' => $mentorUser->id,
                'decision_reason' => $decisionReason,
            ]);

            $localDate = $locked->local_date->format('Y-m-d');

            $attendance = AttendanceDay::where('placement_id', $locked->placement_id)
                ->whereDate('local_date', $localDate)
                ->lockForUpdate()
                ->first();

            if ($decision === 'approved') {
                $note = "Leave approved ({$locked->category}): {$decisionReason}";

                if (!$attendance) {
                    AttendanceDay::create([
                        'placement_id' => $locked->placement_id,
                        'local_date' => $localDate,
                        'daily_status' => 'leave',
                        'review_status' => 'validated',
                        'mentor_note' => $note,
                        'reviewed_at' => now(),
                    ]);
                } elseif ($attendance->check_in_at === null) {
                    $attendance->update([
                        'daily_status' => 'leave',
                        'review_status' => 'validated',
                        'mentor_note' => $note,
                        'reviewed_at' => now(),
                    ]);
                }
            } elseif ($decision === 'rejected') {
                if ($attendance && $attendance->daily_status === 'pending_leave' && $attendance->check_in_at === null) {
                    $attendance->update([
                        'daily_status' => 'absent',
                        'review_status' => 'validated',
                        'mentor_note' => "Izin ditolak: {$decisionReason}",
                        'reviewed_at' => now(),
                    ]);
                }
            }

            return $locked->fresh(['placement.siswa.user', 'placement.perusahaan', 'evidence', 'decisionBy']);
        });
    }

    public function submitEarlyLeaveRequest(AttendanceDay $attendanceDay, array $data): EarlyLeaveRequest
    {
        if (!$attendanceDay->check_in_at) {
            abort(409, 'Tidak dapat mengajukan pulang awal sebelum melakukan presensi masuk.');
        }

        if ($attendanceDay->check_out_at) {
            abort(409, 'Anda sudah melakukan presensi pulang pada tanggal ini.');
        }

        if ($attendanceDay->daily_status !== 'present') {
            abort(409, 'Pengajuan pulang awal hanya berlaku pada hari kerja dengan status hadir.');
        }

        $localDate = Carbon::parse($attendanceDay->local_date);
        $dateString = $localDate->format('Y-m-d');

        $existing = EarlyLeaveRequest::where('placement_id', $attendanceDay->placement_id)
            ->whereDate('date', $dateString)
            ->exists();

        if ($existing) {
            abort(409, 'Pengajuan pulang awal untuk tanggal ini sudah pernah dikirim.');
        }

        $attendanceDay->loadMissing('placement');
        $schedule = $this->scheduleService->resolveEffectiveSchedule(
            $attendanceDay->placement->perusahaan_id,
            $dateString
        );

        if ($schedule) {
            $scheduleDay = $schedule->scheduleDays
                ->firstWhere('day_of_week', $localDate->dayOfWeek);

            if ($scheduleDay && $scheduleDay->end_time) {
                $scheduledEndHm = substr((string) $scheduleDay->end_time, 0, 5);
                if ($data['requested_time'] >= $scheduledEndHm) {
                    throw ValidationException::withMessages([
                        'requested_time' => ['Requested early leave time must be earlier than scheduled end time.'],
                    ]);
                }
            }
        }

        $earlyLeave = EarlyLeaveRequest::create([
            'placement_id' => $attendanceDay->placement_id,
            'date' => $dateString,
            'requested_time' => $data['requested_time'],
            'reason' => $data['reason'],
            'status' => 'pending',
        ]);

        return $earlyLeave->fresh(['approvedBy']);
    }

    public function cancelEarlyLeaveRequest(EarlyLeaveRequest $earlyLeaveRequest): void
    {
        DB::transaction(function () use ($earlyLeaveRequest) {
            $locked = EarlyLeaveRequest::where('id', $earlyLeaveRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== 'pending') {
                abort(409, 'Pengajuan pulang awal yang sudah diputuskan tidak dapat dibatalkan.');
            }

            $locked->delete();
        });
    }

    public function decideEarlyLeaveRequest(
        EarlyLeaveRequest $earlyLeaveRequest,
        User $mentorUser,
        string $decision,
        string $decisionReason
    ): EarlyLeaveRequest {
        return DB::transaction(function () use ($earlyLeaveRequest, $mentorUser, $decision, $decisionReason) {
            $locked = EarlyLeaveRequest::where('id', $earlyLeaveRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== 'pending') {
                abort(409, 'Pengajuan pulang awal ini sudah diputuskan sebelumnya.');
            }

            $locked->update([
                'status' => $decision,
                'approved_by' => $mentorUser->id,
                'approved_at' => now(),
                'decision_reason' => $decisionReason,
            ]);

            return $locked->fresh(['placement.siswa.user', 'placement.perusahaan', 'approvedBy']);
        });
    }

    /**
     * @return array<int, string>
     */
    private function expandDates(array $data): array
    {
        if (!empty($data['local_date'])) {
            return [Carbon::parse($data['local_date'])->format('Y-m-d')];
        }

        $period = CarbonPeriod::create(
            Carbon::parse($data['start_date'])->startOfDay(),
            Carbon::parse($data['end_date'])->startOfDay()
        );

        $dates = [];
        foreach ($period as $day) {
            $dates[] = $day->format('Y-m-d');
        }

        return $dates;
    }

    /**
     * @param array<int, string> $dates
     */
    private function validateDatesWithinPlacement(Placement $placement, array $dates): void
    {
        $minDate = $placement->start_date->format('Y-m-d');
        $maxDate = $placement->end_date?->format('Y-m-d');

        if ($placement->pklPeriod) {
            $periodStart = $placement->pklPeriod->start_date->format('Y-m-d');
            $periodEnd = $placement->pklPeriod->end_date->format('Y-m-d');

            if ($periodStart > $minDate) {
                $minDate = $periodStart;
            }
            if (!$maxDate || $periodEnd < $maxDate) {
                $maxDate = $periodEnd;
            }
        }

        foreach ($dates as $date) {
            if ($date < $minDate || ($maxDate && $date > $maxDate)) {
                throw ValidationException::withMessages([
                    'local_date' => ["Selected date {$date} is outside your active placement period."],
                ]);
            }
        }
    }
}
