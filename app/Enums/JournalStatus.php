<?php

namespace App\Enums;

enum JournalStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case RevisionRequired = 'revision_required';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Menunggu Review',
            self::Approved => 'Disetujui',
            self::RevisionRequired => 'Perlu Revisi',
        };
    }

    public function isLocked(): bool
    {
        return $this === self::Approved;
    }
}
