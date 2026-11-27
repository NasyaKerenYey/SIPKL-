<?php

namespace App\Notifications;

use App\Models\Assessment;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class AssessmentFinalized extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        protected Assessment $assessment,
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
            'type' => 'assessment_finalized',
            'assessment_id' => $this->assessment->id,
            'placement_id' => $this->assessment->placement_id,
            'status' => $this->assessment->status,
            'message' => 'Penilaian PKL Anda telah difinalisasi.',
        ];
    }

    public function databaseType(object $notifiable): string
    {
        return 'assessment_finalized';
    }
}
