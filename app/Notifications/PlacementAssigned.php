<?php

namespace App\Notifications;

use App\Models\Placement;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class PlacementAssigned extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        protected Placement $placement,
        protected string $action = 'created',
    ) {
        $this->onQueue(config('sipkl.notifications.queue', 'notifications'));
    }

    public function via(object $notifiable): array
    {
        return config('sipkl.notifications.channels', ['database']);
    }

    public function toArray(object $notifiable): array
    {
        $actionLabel = match ($this->action) {
            'created' => 'dibuat',
            'transferred' => 'dipindahkan',
            'terminated' => 'dihentikan',
            default => $this->action,
        };

        return [
            'type' => 'placement_assigned',
            'placement_id' => $this->placement->id,
            'perusahaan_id' => $this->placement->perusahaan_id,
            'action' => $this->action,
            'message' => "Penempatan PKL Anda telah {$actionLabel}.",
        ];
    }

    public function databaseType(object $notifiable): string
    {
        return 'placement_assigned';
    }
}
