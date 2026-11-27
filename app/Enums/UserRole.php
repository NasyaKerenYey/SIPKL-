<?php

namespace App\Enums;

enum UserRole: string
{
    case Admin = 'admin';
    case Guru = 'guru';
    case Siswa = 'siswa';
    case Mentor = 'mentor';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Administrator',
            self::Guru => 'Guru Pembimbing',
            self::Siswa => 'Siswa',
            self::Mentor => 'Mentor',
        };
    }
}
