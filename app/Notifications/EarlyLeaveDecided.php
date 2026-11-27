<?php

namespace App\Notifications;

use App\Models\EarlyLeaveRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class EarlyLeaveDecided extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        protected EarlyLeaveRequest $earlyLeaveRequest,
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
            'type' => 'early_leave_decided',
            'early_leave_request_id' => $this->earlyLeaveRequest->id,
            'decision' => $this->decision,
            'decision_reason' => $this->earlyLeaveRequest->decision_reason,
            'message' => "Pengajuan pulang awal telah {$status}.",
        ];
    }

    public function databaseType(object $notifiable): string
    {
        return 'early_leave_decided';
    }
}
