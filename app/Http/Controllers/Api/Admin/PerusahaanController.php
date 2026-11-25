<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\PerusahaanResource;
use App\Models\Perusahaan;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PerusahaanController extends BaseController
{
    public function index(Request $request)
    {
        $perusahaans = Perusahaan::with(['workSchedules' => fn ($q) => $q->with(['scheduleDays', 'holidays'])->orderByDesc('effective_from')])
            ->when($request->input('search'), function ($q, $s) {
                $q->where(function ($sub) use ($s) {
                    $sub->where('nama', 'like', "%{$s}%")
                        ->orWhere('bidang_usaha', 'like', "%{$s}%")
                        ->orWhere('alamat', 'like', "%{$s}%")
                        ->orWhere('email', 'like', "%{$s}%");
                });
            })
            ->when($request->has('is_active') && $request->input('is_active') !== '', function ($q) use ($request) {
                $q->where('is_active', filter_var($request->input('is_active'), FILTER_VALIDATE_BOOLEAN));
            })
            ->orderByDesc('id')
            ->paginate(50);

        return $this->paginateResponse(
            PerusahaanResource::collection($perusahaans),
            [
                'current_page' => $perusahaans->currentPage(),
                'last_page' => $perusahaans->lastPage(),
                'per_page' => $perusahaans->perPage(),
                'total' => $perusahaans->total(),
            ]
        );
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'bidang_usaha' => ['nullable', 'string', 'max:255'],
            'alamat' => ['required', 'string', 'max:1000'],
            'no_telp' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:255'],
            'website' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'radius_absensi' => ['nullable', 'integer', 'min:10', 'max:10000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $data['is_active'] =$data['is_active'] ?? true;

        $recentDuplicate = Perusahaan::where('nama',$data['nama'])
            ->where('alamat', $data['alamat'])
            ->where('created_at', '>=', now()->subSeconds(30))
            ->first();

        if ($recentDuplicate) {
            return $this->successResponse(
                new PerusahaanResource($recentDuplicate),
                'Data perusahaan mitra sudah tersimpan.',
                200
            );
        }

        $perusahaan = DB::transaction(function () use ($data, $request) {
            $perusahaan = Perusahaan::create($data);

            AuditLogger::record(
                $request->user(),
                'perusahaan.created',
                "Menambahkan mitra perusahaan baru: {$perusahaan->nama}.",
                $perusahaan,
                $perusahaan->nama,
                ['bidang_usaha' => $perusahaan->bidang_usaha],
                $request
            );

            return $perusahaan;
        });

        return $this->successResponse(
            new PerusahaanResource($perusahaan),
            'Data perusahaan mitra berhasil ditambahkan.',
            201
        );
    }

    public function show(Perusahaan $perusahaan)
    {
        return $this->successResponse(new PerusahaanResource($perusahaan));
    }

    public function update(Request $request, Perusahaan $perusahaan)
    {
        $data = $request->validate([
            'nama' => ['sometimes', 'required', 'string', 'max:255'],
            'bidang_usaha' => ['nullable', 'string', 'max:255'],
            'alamat' => ['sometimes', 'required', 'string', 'max:1000'],
            'no_telp' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:255'],
            'website' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'radius_absensi' => ['nullable', 'integer', 'min:10', 'max:10000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        DB::transaction(function () use ($perusahaan, $data, $request) {
            $wasActive = (bool) $perusahaan->is_active;
            $perusahaan->update($data);

            $isStatusOnly = array_keys($data) === ['is_active'];
            $action = $isStatusOnly
                ? ($perusahaan->is_active ? 'perusahaan.activated' : 'perusahaan.deactivated')
                : 'perusahaan.updated';
            $summary = $isStatusOnly
                ? ($perusahaan->is_active
                    ? "Mengaktifkan kembali mitra perusahaan {$perusahaan->nama}."
                    : "Menonaktifkan mitra perusahaan {$perusahaan->nama}.")
                : "Memperbarui data mitra perusahaan {$perusahaan->nama}.";

            AuditLogger::record(
                $request->user(),
                $action,
                $summary,
                $perusahaan,
                $perusahaan->nama,
                ['was_active' => $wasActive, 'is_active' => (bool) $perusahaan->is_active],
                $request
            );
        });

        return $this->successResponse(
            new PerusahaanResource($perusahaan->fresh()),
            'Data perusahaan mitra berhasil diperbarui.'
        );
    }
}
