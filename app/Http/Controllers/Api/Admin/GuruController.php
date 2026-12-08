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
        $sekolahId = $this->userSchoolId($request);
        $gurus = Guru::with(['user', 'sekolah'])
            ->when($sekolahId, fn ($q) => $q->where('sekolah_id', $sekolahId))
            ->when($request->input('sekolah_id'), fn ($q, $id) => $q->where('sekolah_id', $id))
            ->when($request->input('search'), function ($q, $s) {
                $q->where(function ($sub) use ($s) {
                    $sub->where('nip', 'like', "%{$s}%")
                        ->orWhere('nuptk', 'like', "%{$s}%")
                        ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$s}%")->orWhere('email', 'like', "%{$s}%"));
                });
            })
            ->orderByDesc('id')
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
        AuditService::log($request->user()->id, 'admin.guru.created', Guru::class, $guru->id, $request->input('reason'), null, $this->sanitizeForAudit($guru->toArray()), $request);
        return $this->successResponse(new GuruResource($guru->load(['user', 'sekolah'])), 'Profil guru berhasil dibuat', 201);
    }

    public function show(Guru $guru)
    {
        return $this->successResponse(new GuruResource($guru->load(['user', 'sekolah'])));
    }

    public function update(UpdateGuruRequest $request, Guru $guru)
    {
        $before = $guru->toArray();
        $guru->update($request->validated());
        AuditService::log($request->user()->id, 'admin.guru.updated', Guru::class, $guru->id, $request->input('reason'), $this->sanitizeForAudit($before), $this->sanitizeForAudit($guru->fresh()->toArray()), $request);
        return $this->successResponse(new GuruResource($guru->fresh(['user', 'sekolah'])), 'Data guru berhasil diperbarui');
    }

    public function destroy(Request $request, Guru $guru)
    {
        $before = $guru->toArray();
        $guru->delete();
        AuditService::log($request->user()->id, 'admin.guru.deleted', Guru::class, $guru->id, $request->input('reason'), $this->sanitizeForAudit($before), [], $request);
        return $this->successResponse(null, 'Profil guru berhasil dihapus');
    }
}
