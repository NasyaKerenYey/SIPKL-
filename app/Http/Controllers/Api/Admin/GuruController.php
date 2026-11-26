<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreGuruRequest;
use App\Http\Requests\UpdateGuruRequest;
use App\Http\Resources\GuruResource;
use App\Models\Guru;
use App\Services\AuditService;
use Illuminate\Http\Request;

class GuruController extends BaseController
{
    public function index(Request $request)
    {
        $gurus = Guru::with(['user', 'sekolah'])
            ->when($request->input('sekolah_id'), fn ($query, $sekolahId) => $query->where('sekolah_id', $sekolahId))
            ->when($request->input('search'), function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('nip', 'like', "%{$search}%")
                        ->orWhere('nuptk', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($userQuery) => $userQuery
                            ->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%"));
                });
            })
            ->paginate($request->integer('per_page', 15));

        return $this->paginateResponse(GuruResource::collection($gurus), [
            'current_page' => $gurus->currentPage(),
            'last_page' => $gurus->lastPage(),
            'per_page' => $gurus->perPage(),
            'total' => $gurus->total(),
        ]);
    }

    public function store(StoreGuruRequest $request)
    {
        $guru = Guru::create($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.teacher.created',
            Guru::class,
            $guru->id,
            $request->input('reason', null),
            null,
            null,
            $request
        );

        return $this->successResponse(
            new GuruResource($guru->load(['user', 'sekolah'])),
            'Profil guru berhasil dibuat',
            201
        );
    }

    public function show(Guru $guru)
    {
        return $this->successResponse(new GuruResource($guru->load(['user', 'sekolah'])));
    }

    public function update(UpdateGuruRequest $request, Guru $guru)
    {
        $before = $guru->toArray();
        $guru->update($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.teacher.updated',
            Guru::class,
            $guru->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($guru->fresh()->toArray()),
            $request
        );

        return $this->successResponse(
            new GuruResource($guru->fresh()->load(['user', 'sekolah'])),
            'Profil guru berhasil diperbarui'
        );
    }

    public function destroy(Request $request, Guru $guru)
    {
        $before = $guru->toArray();

        if ($guru->siswa()->exists() || $guru->placements()->exists()) {
            return $this->errorResponse('Tidak dapat menghapus guru yang memiliki siswa atau penempatan.', 422);
        }

        $guru->delete();

        AuditService::log(
            $request->user()->id,
            'admin.teacher.deleted',
            Guru::class,
            $guru->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            [],
            $request
        );

        return $this->successResponse(null, 'Profil guru berhasil dihapus');
    }
}
