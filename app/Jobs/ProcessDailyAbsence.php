<?php

namespace App\Jobs;

use App\Models\AttendanceDay;
use App\Models\DailyAbsenceJob;
use App\Models\LeaveRequest;
use App\Services\AuditService;
use Carbon\CarbonInterface;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;

class ProcessDailyAbsence implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(protected string $date, protected int $schoolId)
    {
    }

    public function handle(): void
    {
        $job = DailyAbsenceJob::create([
            'date' => $this->date,
            'status' => 'processing',
            'total_count' => 0,
            'processed_count' => 0,
        ]);

        try {
            $absentees = $this->getAbsenteesForDate($this->date, $this->schoolId);
            
            $job->total_count = count($absentees);
            $job->save();

            DB::transaction(function () use ($absentees, $job) {
                foreach ($absentees as $absentee) {
                    $this->markAsAbsent($absentee);
                    $job->processed_count = $job->processed_count + 1;
                    $job->save();
                }
            });

            $job->status = 'completed';
            $job->processed_at = now();
            $job->save();
        } catch (\Throwable $e) {
            $job->status = 'failed';
            $job->error_message = $e->getMessage();
            $job->save();
            throw $e;
        }
    }

    protected function getAbsenteesForDate(string $date, int $schoolId): array
    {
        $attendanceDays = AttendanceDay::whereDate('local_date', $date)
            ->whereHas('placement', function ($query) use ($schoolId) {
                $query->whereHas('siswa', fn ($q) => $q->where('sekolah_id', $schoolId));
            })
            ->where('daily_status', 'present')
            ->whereNull('check_out_at')
            ->get();

        return $attendanceDays->toArray();
    }

    protected function markAsAbsent(AttendanceDay $attendanceDay): void
    {
        $attendanceDay->update([
            'daily_status' => 'absent',
            'absent_reason' => 'no_checkout',
        ]);

        AuditService::log(
            0,
            'daily_absence_processed',
            'AttendanceDay',
            $attendanceDay->id,
            'No checkout record found by daily job',
            ['daily_status' => 'present'],
            ['daily_status' => 'absent', 'absent_reason' => 'no_checkout']
        );
    }
}
