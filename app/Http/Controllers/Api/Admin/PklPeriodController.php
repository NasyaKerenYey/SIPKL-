<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\PklPeriodResource;
use App\Models\PklPeriod;
use App\Services\AuditService;
use Illuminate\Http\Request;

class PklPeriodController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahId = $this->userSchoolId($request);
        $query = PklPeriod::query();
        if ($sekolahId) {
            $query->where('sekolah_id', $sekolahId);
        }
        $periods = $query->paginate(15);

        return $this->paginateResponse(PklPeriodResource::collection($periods), [
            'current_page' => $periods->currentPage(),
            'last_page' => $periods->lastPage(),
            'per_page' => $periods->perPage(),
            'total' => $periods->total(),
        ]);
    }

    public function store(Request $request)
    {
        $sekolahId = $this->userSchoolId($request);

        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'status' => ['required', 'in:active,inactive,completed'],
        ];

        if (!$sekolahId) {
            $rules['sekolah_id'] = ['required', 'exists:sekolahs,id'];
        }

        $validated = $request->validate($rules);

        $period = PklPeriod::create([
            'sekolah_id' => $sekolahId ?? $validated['sekolah_id'],
            'name' => $validated['name'],
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'],
            'status' => $validated['status'],
        ]);

        AuditService::log(
            $request->user()->id,
            'admin.period.created',
            PklPeriod::class,
            $period->id,
            $request->input('reason', null),
            null,
            null,
            $request
        );

        return $this->successResponse(new PklPeriodResource($period), 'Periode PKL berhasil dibuat', 201);
    }

    public function show(PklPeriod $period)
    {
        return $this->successResponse(new PklPeriodResource($period));
    }

    public function update(Request $request, PklPeriod $period)
    {
        $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'start_date' => ['sometimes', 'date'],
            'end_date' => ['sometimes', 'date', 'after:start_date'],
            'status' => ['sometimes', 'in:active,inactive,completed'],
        ]);

        $before = $period->toArray();
        $period->update($request->only(['name', 'start_date', 'end_date', 'status']));

        AuditService::log(
            $request->user()->id,
            'admin.period.updated',
            PklPeriod::class,
            $period->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($period->fresh()->toArray()),
            $request
        );

        return $this->successResponse(new PklPeriodResource($period), 'Periode PKL berhasil diperbarui');
    }

    public function destroy(Request $request, PklPeriod $period)
    {
        $before = $period->toArray();

        $period->delete();

        AuditService::log(
            $request->user()->id,
            'admin.period.deleted',
            PklPeriod::class,
            $period->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            [],
            $request
        );

        return $this->successResponse(null, 'Periode PKL berhasil dihapus');
    }
}
