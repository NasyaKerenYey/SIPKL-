<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MentorReport extends Model
{
    protected $fillable = [
        'placement_id',
        'mentor_id',
        'teacher_id',
        'jenis',
        'uraian',
        'status',
        'permintaan_data',
        'catatan_guru',
        'rekomendasi_jenis',
        'rekomendasi_catatan',
        'catatan_admin',
        'decided_by',
        'decided_at',
        'timeline',
    ];

    protected $casts = [
        'timeline' => 'array',
        'decided_at' => 'datetime',
    ];

    public function placement(): BelongsTo
    {
        return $this->belongsTo(Placement::class);
    }

    public function mentor(): BelongsTo
    {
        return $this->belongsTo(Mentor::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Guru::class, 'teacher_id');
    }

    public function toFrontendArray(): array
    {
        $placement = $this->placement;
        $siswa = $placement?->siswa;
        $perusahaan = $placement?->perusahaan;
        $teacher = $this->teacher ?? $placement?->teacher;

        return [
            'id' => (string) $this->id,
            'rawId' => $this->id,
            'penempatanId' => (string) $this->placement_id,
            'siswaId' => (string) ($placement?->siswa_id ?? ''),
            'jenis' => $this->jenis,
            'uraian' => $this->uraian,
            'status' => $this->status,
            'permintaanData' => $this->permintaan_data,
            'rekomendasi' => $this->rekomendasi_jenis
                ? [
                    'jenis' => $this->rekomendasi_jenis,
                    'catatan' => $this->rekomendasi_catatan ?? '',
                ]
                : null,
            'rekomendasiText' => $this->rekomendasi_catatan ?: ($this->rekomendasi_jenis ?? ''),
            'catatanGuru' => $this->permintaan_data ?: ($this->catatan_guru ?? ''),
            'catatanAdmin' => $this->catatan_admin ?? '',
            'dibuat' => $this->created_at?->toIso8601String(),
            'tanggal' => $this->created_at?->toIso8601String(),
            'guruNama' => $teacher?->nama ?? 'Guru Pembimbing',
            'mentorNama' => $this->mentor?->nama ?? 'Mentor Industri',
            'siswa' => [
                'id' => (string) ($siswa?->id ?? $placement?->siswa_id ?? ''),
                'nama' => $siswa?->nama ?? 'Siswa PKL',
                'kelas' => $siswa?->jurusan ?? 'XII',
                'nisn' => $siswa?->nis ?? '-',
                'perusahaan' => [
                    'id' => (string) ($perusahaan?->id ?? ''),
                    'nama' => $perusahaan?->nama ?? 'Perusahaan Mitra',
                ],
            ],
            'timeline' => is_array($this->timeline) ? $this->timeline : [],
        ];
    }
}
