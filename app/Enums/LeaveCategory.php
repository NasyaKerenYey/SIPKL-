<?php

namespace App\Enums;

enum LeaveCategory: string
{
    case Sick = 'sick';
    case Permission = 'permission';
    case SchoolDispensation = 'school_dispensation';

    public function label(): string
    {
        return match ($this) {
            self::Sick => 'Sakit',
            self::Permission => 'Izin',
            self::SchoolDispensation => 'Dispensasi Sekolah',
        };
    }
}
