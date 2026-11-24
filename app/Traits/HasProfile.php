<?php

namespace App\Traits;

use App\Models\Siswa;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Admin;

trait HasProfile
{
    public function isSiswa(): bool
    {
        return $this->role === 'siswa' && $this->siswa;
    }

    public function isGuru(): bool
    {
        return $this->role === 'guru' && $this->guru;
    }

    public function isMentor(): bool
    {
        return $this->role === 'mentor' && $this->mentor;
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin' && $this->admin;
    }

    public function getSiswa(): ?Siswa
    {
        return $this->siswa;
    }

    public function getGuru(): ?Guru
    {
        return $this->guru;
    }

    public function getMentor(): ?Mentor
    {
        return $this->mentor;
    }

    public function getAdmin(): ?Admin
    {
        return $this->admin;
    }
}
