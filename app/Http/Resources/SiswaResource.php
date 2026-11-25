<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SiswaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'nis' => $this->nis,
            'nisn' => $this->nisn,
            'sekolah_id' => $this->sekolah_id,
            'kelas' => $this->kelas,
            'jurusan' => $this->jurusan,
            'no_telp' => $this->no_telp,
            'alamat' => $this->alamat,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
