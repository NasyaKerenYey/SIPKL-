<?php

namespace App\Notifications;

use App\Models\LeaveRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class LeaveRequestDecided extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        protected LeaveRequest $leaveRequest,
        protected string $decision,
    ) {
        $this->onQueue(config('sipkl.notifications.queue', 'notifications'));
    }

    public function via(object $notifiable): array
    {
        return config('sipkl.notifications.channels', ['database']);
    }

    public function toArray(object $notifiable): array
    {
        $status = $this->decision === 'approved' ? 'disetujui' : 'ditolak';

        return [
            'type' => 'leave_request_decided',
            'leave_request_id' => $this->leaveRequest->id,
            'category' => $this->leaveRequest->category,
            'local_date' => $this->leaveRequest->local_date->toDateString(),
            'decision' => $this->decision,
            'decision_reason' => $this->leaveRequest->decision_reason,
            'message' => "Pengajuan izin tanggal {$this->leaveRequest->local_date->toDateString()} telah {$status}.",
        ];
    }

    public function databaseType(object $notifiable): string
    {
        return 'leave_request_decided';
    }
}
