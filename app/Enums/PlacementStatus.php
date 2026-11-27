<?php

namespace App\Enums;

enum PlacementStatus: string
{
    case Active = 'active';
    case Moved = 'moved';
    case Terminated = 'terminated';
    case Completed = 'completed';

    public function label(): string
    {
        return match ($this) {
            self::Active => 'Aktif',
            self::Moved => 'Dipindahkan',
            self::Terminated => 'Dihentikan',
            self::Completed => 'Selesai',
        };
    }

    public function isClosed(): bool
    {
        return in_array($this, [self::Moved, self::Terminated, self::Completed]);
    }
}
