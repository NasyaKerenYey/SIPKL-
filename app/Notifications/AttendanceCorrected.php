<?php

namespace App\Notifications;

use App\Models\AttendanceDay;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class AttendanceCorrected extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        protected AttendanceDay $attendanceDay,
        protected string $reason,
    ) {
        $this->onQueue(config('sipkl.notifications.queue', 'notifications'));
    }

    public function via(object $notifiable): array
    {
        return config('sipkl.notifications.channels', ['database']);
    }

    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'attendance_corrected',
            'attendance_day_id' => $this->attendanceDay->id,
            'local_date' => $this->attendanceDay->local_date->toDateString(),
            'reason' => $this->reason,
            'message' => "Data absensi tanggal {$this->attendanceDay->local_date->toDateString()} telah dikoreksi oleh mentor.",
        ];
    }

    public function databaseType(object $notifiable): string
    {
        return 'attendance_corrected';
    }
}
