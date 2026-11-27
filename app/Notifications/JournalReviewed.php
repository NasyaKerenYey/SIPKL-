<?php

namespace App\Notifications;

use App\Models\DailyJournal;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class JournalReviewed extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        protected DailyJournal $journal,
        protected string $decision,
        protected ?string $comment = null,
    ) {
        $this->onQueue(config('sipkl.notifications.queue', 'notifications'));
    }

    public function via(object $notifiable): array
    {
        return config('sipkl.notifications.channels', ['database']);
    }

    public function toArray(object $notifiable): array
    {
        $status = $this->decision === 'approved' ? 'disetujui' : 'perlu revisi';

        return [
            'type' => 'journal_reviewed',
            'journal_id' => $this->journal->id,
            'local_date' => $this->journal->local_date->toDateString(),
            'decision' => $this->decision,
            'comment' => $this->comment,
            'message' => "Jurnal tanggal {$this->journal->local_date->toDateString()} telah {$status}.",
        ];
    }

    public function databaseType(object $notifiable): string
    {
        return 'journal_reviewed';
    }
}
