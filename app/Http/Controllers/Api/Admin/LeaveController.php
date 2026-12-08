<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\EarlyLeaveRequestResource;
use App\Http\Resources\LeaveRequestResource;
use App\Models\EarlyLeaveRequest;
use App\Models\LeaveRequest;
use Illuminate\Http\Request;

class LeaveController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahId = $this->userSchoolId($request);

        $leaves = LeaveRequest::with(['placement.pklPeriod', 'placement.siswa.user', 'placement.perusahaan', 'evidence', 'decisionBy'])
            ->when($sekolahId, function ($q) use ($sekolahId) {
                $q->whereHas('placement.pklPeriod', fn ($pq) => $pq->where('sekolah_id', $sekolahId));
            })
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->category, fn ($q, $c) => $q->where('category', $c))
            ->when($request->local_date, fn ($q, $d) => $q->whereDate('local_date', $d))
            ->when($request->placement_id, fn ($q, $p) => $q->where('placement_id', $p))
            ->when($request->perusahaan_id, function ($q, $companyId) {
                $q->whereHas('placement', fn ($pq) => $pq->where('perusahaan_id', $companyId));
            })
            ->orderByDesc('local_date')
            ->paginate(30);

        return $this->paginateResponse(
            LeaveRequestResource::collection($leaves),
            [
                'current_page' => $leaves->currentPage(),
                'last_page' => $leaves->lastPage(),
                'per_page' => $leaves->perPage(),
                'total' => $leaves->total(),
            ]
        );
    }

    public function show(Request $request, LeaveRequest $leaveRequest)
    {
        $sekolahId = $this->userSchoolId($request);
        $leaveRequest->load(['placement.pklPeriod', 'placement.siswa.user', 'placement.perusahaan', 'evidence', 'decisionBy']);

        if ($sekolahId && $leaveRequest->placement->pklPeriod->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('Data pengajuan izin tidak ditemukan.', 404);
        }

        return $this->successResponse(new LeaveRequestResource($leaveRequest));
    }

    public function indexEarlyLeave(Request $request)
    {
        $sekolahId = $this->userSchoolId($request);

        $earlyLeaves = EarlyLeaveRequest::with(['placement.pklPeriod', 'placement.siswa.user', 'placement.perusahaan', 'approvedBy'])
            ->when($sekolahId, function ($q) use ($sekolahId) {
                $q->whereHas('placement.pklPeriod', fn ($pq) => $pq->where('sekolah_id', $sekolahId));
            })
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->date, fn ($q, $d) => $q->whereDate('date', $d))
            ->when($request->placement_id, fn ($q, $p) => $q->where('placement_id', $p))
            ->orderByDesc('date')
            ->paginate(30);

        return $this->paginateResponse(
            EarlyLeaveRequestResource::collection($earlyLeaves),
            [
                'current_page' => $earlyLeaves->currentPage(),
                'last_page' => $earlyLeaves->lastPage(),
                'per_page' => $earlyLeaves->perPage(),
                'total' => $earlyLeaves->total(),
            ]
        );
    }

    public function showEarlyLeave(Request $request, EarlyLeaveRequest $earlyLeaveRequest)
    {
        $sekolahId = $this->userSchoolId($request);
        $earlyLeaveRequest->load(['placement.pklPeriod', 'placement.siswa.user', 'placement.perusahaan', 'approvedBy']);

        if ($sekolahId && $earlyLeaveRequest->placement->pklPeriod->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('Data pengajuan pulang awal tidak ditemukan.', 404);
        }

        return $this->successResponse(new EarlyLeaveRequestResource($earlyLeaveRequest));
    }
}
