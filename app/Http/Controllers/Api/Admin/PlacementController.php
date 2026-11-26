<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StorePlacementRequest;
use App\Http\Requests\TransferPlacementRequest;
use App\Http\Resources\PlacementResource;
use App\Models\Placement;
use App\Models\PlacementAssignment;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlacementController extends BaseController
{
    public function index(Request $request)
    {
        $placements = Placement::with(['siswa.user', 'perusahaan', 'pklPeriod', 'teacher.user', 'mentor.user'])
            ->when($request->status, fn($q, $s) => $q->where('status', $s))
            ->when($request->pkl_period_id, fn($q, $p) => $q->where('pkl_period_id', $p))
            ->when($request->perusahaan_id, fn($q, $c) => $q->where('perusahaan_id', $c))
            ->paginate(15);

        return $this->paginateResponse(
            PlacementResource::collection($placements),
            [
                'current_page' => $placements->currentPage(),
                'last_page' => $placements->lastPage(),
                'per_page' => $placements->perPage(),
                'total' => $placements->total(),
            ]
        );
    }

    public function store(StorePlacementRequest $request)
    {
        $placement = DB::transaction(function () use ($request) {
            $data = $request->validated();
            $data['status'] = 'active';

            $placement = Placement::create($data);

            if (!empty($data['teacher_id'])) {
                $guru = \App\Models\Guru::find($data['teacher_id']);
                if ($guru) {
                    PlacementAssignment::create([
                        'placement_id' => $placement->id,
                        'user_id' => $guru->user_id,
                        'role' => 'teacher',
                        'start_date' => $data['start_date'],
                        'assigned_by' => $request->user()?->id,
                    ]);
                }
            }

            if (!empty($data['mentor_id'])) {
                $mentor = \App\Models\Mentor::find($data['mentor_id']);
                if ($mentor) {
                    PlacementAssignment::create([
                        'placement_id' => $placement->id,
                        'user_id' => $mentor->user_id,
                        'role' => 'mentor',
                        'start_date' => $data['start_date'],
                        'assigned_by' => $request->user()?->id,
                    ]);
                }
            }

            return $placement;
        });

        AuditService::log(
            $request->user()->id,
            'admin.placement.created',
            Placement::class,
            $placement->id,
            $request->input('reason', null),
            null,
            null,
            $request
        );

        return $this->successResponse(
            new PlacementResource($placement->load(['siswa.user', 'perusahaan', 'pklPeriod', 'teacher.user', 'mentor.user'])),
            'Penempatan berhasil dibuat',
            201
        );
    }

    public function show(Placement $placement)
    {
        return $this->successResponse(
            new PlacementResource($placement->load(['siswa.user', 'perusahaan', 'pklPeriod', 'teacher.user', 'mentor.user']))
        );
    }

    public function transfer(TransferPlacementRequest $request, Placement $placement)
    {
        if ($placement->status !== 'active') {
            return $this->errorResponse('Hanya penempatan aktif yang dapat dipindahkan.', 422);
        }

        $newPlacement = DB::transaction(function () use ($request, $placement) {
            $data = $request->validated();

            // 1. Close current placement
            $placement->update([
                'status' => 'moved',
                'end_date' => $data['transfer_date'],
                'reason' => $data['reason'],
            ]);

            // 2. Close existing active assignments
            PlacementAssignment::where('placement_id', $placement->id)
                ->whereNull('end_date')
                ->update(['end_date' => $data['transfer_date']]);

            // 3. Create new sequential placement
            $newPlacement = Placement::create([
                'siswa_id' => $placement->siswa_id,
                'pkl_period_id' => $placement->pkl_period_id,
                'perusahaan_id' => $data['new_perusahaan_id'],
                'teacher_id' => $data['new_teacher_id'] ?? $placement->teacher_id,
                'mentor_id' => $data['new_mentor_id'] ?? null,
                'start_date' => $data['transfer_date'],
                'status' => 'active',
            ]);

            // 4. Create new assignments for new placement
            $teacherId = $data['new_teacher_id'] ?? $placement->teacher_id;
            if ($teacherId) {
                $guru = \App\Models\Guru::find($teacherId);
                if ($guru) {
                    PlacementAssignment::create([
                        'placement_id' => $newPlacement->id,
                        'user_id' => $guru->user_id,
                        'role' => 'teacher',
                        'start_date' => $data['transfer_date'],
                        'assigned_by' => $request->user()?->id,
                    ]);
                }
            }

            if (!empty($data['new_mentor_id'])) {
                $mentor = \App\Models\Mentor::find($data['new_mentor_id']);
                if ($mentor) {
                    PlacementAssignment::create([
                        'placement_id' => $newPlacement->id,
                        'user_id' => $mentor->user_id,
                        'role' => 'mentor',
                        'start_date' => $data['transfer_date'],
                        'assigned_by' => $request->user()?->id,
                    ]);
                }
            }

            return $newPlacement;
        });

        AuditService::log(
            $request->user()->id,
            'admin.placement.transferred',
            Placement::class,
            $placement->id,
            $request->input('reason', null),
            ['placement_id' => $placement->id, 'status' => $placement->status],
            ['placement_id' => $placement->id, 'status' => $placement->fresh()->status, 'new_placement_id' => $newPlacement->id],
            $request
        );

        return $this->successResponse(
            new PlacementResource($newPlacement->load(['siswa.user', 'perusahaan', 'pklPeriod', 'teacher.user', 'mentor.user'])),
            'Siswa berhasil dipindahkan ke penempatan baru.'
        );
    }

    public function terminate(Request $request, Placement $placement)
    {
        $validated = $request->validate([
            'end_date' => ['required', 'date'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        if ($placement->status !== 'active') {
            return $this->errorResponse('Hanya penempatan aktif yang dapat dihentikan.', 422);
        }

        $before = $placement->toArray();

        DB::transaction(function () use ($placement, $validated) {
            $placement->update([
                'status' => 'terminated',
                'end_date' => $validated['end_date'],
                'reason' => $validated['reason'],
            ]);

            PlacementAssignment::where('placement_id', $placement->id)
                ->whereNull('end_date')
                ->update(['end_date' => $validated['end_date']]);
        });

        AuditService::log(
            $request->user()->id,
            'admin.placement.terminated',
            Placement::class,
            $placement->id,
            $validated['reason'],
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($placement->fresh()->toArray()),
            $request
        );

        return $this->successResponse(null, 'Penempatan berhasil dihentikan.');
    }
}
