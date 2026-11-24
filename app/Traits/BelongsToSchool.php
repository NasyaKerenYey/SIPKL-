<?php

namespace App\Traits;

use App\Models\Guru;
use App\Models\Siswa;
use App\Models\Mentor;
use App\Models\Admin;
use Illuminate\Support\Facades\DB;

trait BelongsToSchool
{
    public function scopeSchoolScoped($query, $userId)
    {
        $user = $this->find($userId);
        
        if (!$user) {
            return $query->where('1', '0');
        }

        switch ($user->role) {
            case 'admin':
                return $query->where('sekolah_id', $user->admin->sekolah_id);
            case 'guru':
                return $query->where('id', $user->guru->sekolah_id);
            case 'siswa':
                return $query->where('id', $user->siswa->sekolah_id);
            case 'mentor':
                return $query;
            default:
                return $query->where('1', '0');
        }
    }

    public function scopeForUser($query, $userId)
    {
        $user = $this->find($userId);
        
        if (!$user) {
            return $query->where('1', '0');
        }

        switch ($user->role) {
            case 'admin':
                return $query->where('sekolah_id', $user->admin->sekolah_id);
            case 'guru':
                return $query->where('sekolah_id', $user->guru->sekolah_id);
            case 'siswa':
                return $query->where('id', $user->siswa->id);
            case 'mentor':
                return $query->where('perusahaan_id', $user->mentor->perusahaan_id);
            default:
                return $query->where('1', '0');
        }
    }

    public function scopeForSiswa($query, $siswaId)
    {
        return $query->where('siswa_id', $siswaId);
    }

    public function scopeForGuru($query, $guruId)
    {
        return $query->where('guru_id', $guruId);
    }

    public function scopeForMentor($query, $mentorId)
    {
        return $query->where('mentor_id', $mentorId);
    }

    public function scopeForAdmin($query, $adminId)
    {
        return $query->where('admin_id', $adminId);
    }
}
