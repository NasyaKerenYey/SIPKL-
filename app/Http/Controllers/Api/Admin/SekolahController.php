<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreSekolahRequest;
use App\Http\Requests\UpdateSekolahRequest;
use App\Http\Resources\SekolahResource;
use App\Models\Sekolah;
use App\Services\AuditService;
use Illuminate\Http\Request;

class SekolahController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahs = Sekolah::when($request->input('search'), fn($q, $s) => $q->where('nama', 'like', "%{$s}%")->orWhere('npsn', 'like', "%{$s}%"))
            ->when($request->input('jenjang'), fn($q, $j) => $q->where('jenjang', $j))
            ->when($request->input('is_active'), fn($q, $s) => $q->where('is_active', $s))
            ->paginate(15);

        return $this->paginateResponse(
            SekolahResource::collection($sekolahs),
            [
                'current_page' => $sekolahs->currentPage(),
                'last_page' => $sekolahs->lastPage(),
                'per_page' => $sekolahs->perPage(),
                'total' => $sekolahs->total(),
            ]
        );
    }

    public function store(StoreSekolahRequest $request)
    {
        $sekolah = Sekolah::create($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.school.created',
            Sekolah::class,
            $sekolah->id,
            $request->input('reason', null),
            null,
            null,
            $request
        );

        return $this->successResponse(
            new SekolahResource($sekolah),
            'Sekolah berhasil dibuat',
            201
        );
    }

    public function show(Sekolah $sekolah)
    {
        return $this->successResponse(new SekolahResource($sekolah));
    }

    public function update(UpdateSekolahRequest $request, Sekolah $sekolah)
    {
        $before = $sekolah->toArray();
        $sekolah->update($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.school.updated',
            Sekolah::class,
            $sekolah->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($sekolah->fresh()->toArray()),
            $request
        );

        return $this->successResponse(
            new SekolahResource($sekolah->fresh()),
            'Sekolah berhasil diperbarui'
        );
    }

    public function destroy(Request $request, Sekolah $sekolah)
    {
        $before = $sekolah->toArray();

        if ($sekolah->siswa()->exists() || $sekolah->guru()->exists()) {
            return $this->errorResponse('Tidak dapat menghapus sekolah yang memiliki siswa atau guru.', 422);
        }

        $sekolah->delete();

        AuditService::log(
            $request->user()->id,
            'admin.school.deleted',
            Sekolah::class,
            $sekolah->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            [],
            $request
        );

        return $this->successResponse(null, 'Sekolah berhasil dihapus');
    }
}
