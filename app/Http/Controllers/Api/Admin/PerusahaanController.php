<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StorePerusahaanRequest;
use App\Http\Requests\UpdatePerusahaanRequest;
use App\Http\Resources\PerusahaanResource;
use App\Models\Perusahaan;
use App\Services\AuditService;
use Illuminate\Http\Request;

class PerusahaanController extends BaseController
{
    public function index(Request $request)
    {
        $perusahaans = Perusahaan::when($request->input('search'), fn($q, $s) => $q->where('nama', 'like', "%{$s}%")->orWhere('bidang_usaha', 'like', "%{$s}%"))
            ->when($request->input('is_active'), fn($q, $s) => $q->where('is_active', $s))
            ->paginate(15);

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

    public function store(StorePerusahaanRequest $request)
    {
        $perusahaan = Perusahaan::create($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.company.created',
            Perusahaan::class,
            $perusahaan->id,
            $request->input('reason', null),
            null,
            null,
            $request
        );

        return $this->successResponse(
            new PerusahaanResource($perusahaan),
            'Perusahaan berhasil dibuat',
            201
        );
    }

    public function show(Perusahaan $perusahaan)
    {
        return $this->successResponse(new PerusahaanResource($perusahaan));
    }

    public function update(UpdatePerusahaanRequest $request, Perusahaan $perusahaan)
    {
        $before = $perusahaan->toArray();
        $perusahaan->update($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.company.updated',
            Perusahaan::class,
            $perusahaan->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($perusahaan->fresh()->toArray()),
            $request
        );

        return $this->successResponse(
            new PerusahaanResource($perusahaan->fresh()),
            'Perusahaan berhasil diperbarui'
        );
    }

    public function destroy(Request $request, Perusahaan $perusahaan)
    {
        $before = $perusahaan->toArray();

        if ($perusahaan->mentors()->exists()) {
            return $this->errorResponse('Tidak dapat menghapus perusahaan yang memiliki mentor aktif.', 422);
        }

        $perusahaan->delete();

        AuditService::log(
            $request->user()->id,
            'admin.company.deleted',
            Perusahaan::class,
            $perusahaan->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            [],
            $request
        );

        return $this->successResponse(null, 'Perusahaan berhasil dihapus');
    }
}
