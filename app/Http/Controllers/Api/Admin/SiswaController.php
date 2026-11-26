<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreSiswaRequest;
use App\Http\Requests\UpdateSiswaRequest;
use App\Http\Resources\SiswaResource;
use App\Models\Siswa;
use App\Services\AuditService;
use Illuminate\Http\Request;

class SiswaController extends BaseController
{
    public function index(Request $request)
    {
        $siswas = Siswa::with('user')
            ->when($request->input('sekolah_id'), fn ($query, $sekolahId) => $query->where('sekolah_id', $sekolahId))
            ->when($request->input('search'), function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('nisn', 'like', "%{$search}%")
                        ->orWhere('nis', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($userQuery) => $userQuery
                            ->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%"));
                });
            })
            ->paginate($request->integer('per_page', 15));

        return $this->paginateResponse(SiswaResource::collection($siswas), [
            'current_page' => $siswas->currentPage(),
            'last_page' => $siswas->lastPage(),
            'per_page' => $siswas->perPage(),
            'total' => $siswas->total(),
        ]);
    }

    public function store(StoreSiswaRequest $request)
    {
        $siswa = Siswa::create($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.student.created',
            Siswa::class,
            $siswa->id,
            $request->input('reason', null),
            null,
            null,
            $request
        );

        return $this->successResponse(
            new SiswaResource($siswa->load(['user', 'sekolah'])),
            'Profil siswa berhasil dibuat',
            201
        );
    }

    public function show(Siswa $siswa)
    {
        return $this->successResponse(new SiswaResource($siswa->load(['user', 'sekolah'])));
    }

    public function update(UpdateSiswaRequest $request, Siswa $siswa)
    {
        $before = $siswa->toArray();
        $siswa->update($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.student.updated',
            Siswa::class,
            $siswa->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($siswa->fresh()->toArray()),
            $request
        );

        return $this->successResponse(
            new SiswaResource($siswa->fresh()->load(['user', 'sekolah'])),
            'Profil siswa berhasil diperbarui'
        );
    }

    public function destroy(Request $request, Siswa $siswa)
    {
        $before = $siswa->toArray();

        if ($siswa->placements()->exists()) {
            return $this->errorResponse('Tidak dapat menghapus siswa yang memiliki penempatan aktif.', 422);
        }

        $siswa->delete();

        AuditService::log(
            $request->user()->id,
            'admin.student.deleted',
            Siswa::class,
            $siswa->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            [],
            $request
        );

        return $this->successResponse(null, 'Profil siswa berhasil dihapus');
    }
}
