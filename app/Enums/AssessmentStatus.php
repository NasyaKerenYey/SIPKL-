<?php

namespace App\Enums;

enum AssessmentStatus: string
{
    case Draft = 'draft';
    case Partial = 'partial';
    case Complete = 'complete';
    case Finalized = 'finalized';
    case Released = 'released';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draft',
            self::Partial => 'Sebagian Terisi',
            self::Complete => 'Lengkap',
            self::Finalized => 'Difinalisasi',
            self::Released => 'Dirilis',
        };
    }

    public function isLocked(): bool
    {
        return in_array($this, [self::Finalized, self::Released]);
    }
}
