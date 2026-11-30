<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StorePlacementRequest;
use App\Http\Requests\TransferPlacementRequest;
use App\Http\Resources\PlacementResource;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Placement;
use App\Models\PlacementAssignment;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlacementController extends BaseController
{
    public function index(Request $request)
    {
        $placements = Placement::with(['siswa.user', 'perusahaan', 'pklPeriod', 'teacher.user', 'mentor.user'])
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->pkl_period_id, fn ($q, $p) => $q->where('pkl_period_id', $p))
            ->when($request->perusahaan_id, fn ($q, $c) => $q->where('perusahaan_id', $c))
            ->orderByDesc('id')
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
            if (empty($data['mentor_id']) && !empty($data['perusahaan_id'])) {
                $defaultMentor = Mentor::where('perusahaan_id', $data['perusahaan_id'])
                    ->whereHas('user', fn ($q) => $q->where('is_active', true))
                    ->orderBy('id')
                    ->first();
                if ($defaultMentor) {
                    $data['mentor_id'] = $defaultMentor->id;
                }
            }

            $placement = Placement::create($data);

            if (!empty($data['teacher_id'])) {
                $guru = Guru::find($data['teacher_id']);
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
                $mentor = Mentor::find($data['mentor_id']);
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

            $placement->load(['siswa.user', 'perusahaan']);
            AuditLogger::record(
                $request->user(),
                'placement.created',
                "Menempatkan {$placement->siswa?->user?->name} ke {$placement->perusahaan?->nama}.",
                $placement,
                $placement->siswa?->user?->name,
                ['perusahaan_id' => $placement->perusahaan_id],
                $request
            );

            return $placement;
        });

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

    public function changeTeacher(Request $request, Placement $placement)
    {
        $validated = $request->validate([
            'teacher_id' => ['required', 'integer', 'exists:gurus,id'],
            'effective_date' => ['nullable', 'date'],
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        if ($placement->status !== 'active') {
            return $this->errorResponse('Guru pembimbing hanya dapat diganti pada penempatan aktif.', 422);
        }

        if ((int) $placement->teacher_id === (int) $validated['teacher_id']) {
            return $this->errorResponse('Guru pembimbing yang dipilih sama dengan guru saat ini.', 422);
        }

        $effectiveDate = $validated['effective_date'] ?? now()->toDateString();

        DB::transaction(function () use ($placement, $validated, $effectiveDate, $request) {
            PlacementAssignment::where('placement_id', $placement->id)
                ->where('role', 'teacher')
                ->whereNull('end_date')
                ->update(['end_date' => $effectiveDate]);

            $newGuru = Guru::with('user')->findOrFail($validated['teacher_id']);

            PlacementAssignment::create([
                'placement_id' => $placement->id,
                'user_id' => $newGuru->user_id,
                'role' => 'teacher',
                'start_date' => $effectiveDate,
                'assigned_by' => $request->user()?->id,
            ]);

            $placement->update([
                'teacher_id' => $newGuru->id,
            ]);

            $placement->load(['siswa.user', 'perusahaan']);
            AuditLogger::record(
                $request->user(),
                'placement.teacher_changed',
                "Mengganti guru pembimbing {$placement->siswa?->user?->name} menjadi {$newGuru->user?->name}.",
                $placement,
                $placement->siswa?->user?->name,
                ['new_teacher_id' => $newGuru->id, 'reason' => $validated['reason']],
                $request
            );
        });

        return $this->successResponse(
            new PlacementResource($placement->fresh(['siswa.user', 'perusahaan', 'pklPeriod', 'teacher.user', 'mentor.user'])),
            'Guru pembimbing berhasil diperbarui tanpa memutus penempatan.'
        );
    }

    public function changeMentor(Request $request, Placement $placement)
    {
        $validated = $request->validate([
            'mentor_id' => ['required', 'integer', 'exists:mentors,id'],
            'effective_date' => ['nullable', 'date'],
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        if ($placement->status !== 'active') {
            return $this->errorResponse('Mentor industri hanya dapat diganti pada penempatan aktif.', 422);
        }

        if ((int) $placement->mentor_id === (int) $validated['mentor_id']) {
            return $this->errorResponse('Mentor industri yang dipilih sama dengan mentor saat ini.', 422);
        }

        $newMentor = Mentor::with('user')->findOrFail($validated['mentor_id']);
        if ((int) $newMentor->perusahaan_id !== (int) $placement->perusahaan_id) {
            return $this->errorResponse('Mentor yang dipilih tidak terdaftar pada perusahaan penempatan siswa ini.', 422);
        }

        $effectiveDate = $validated['effective_date'] ?? now()->toDateString();

        DB::transaction(function () use ($placement, $newMentor, $validated, $effectiveDate, $request) {
            PlacementAssignment::where('placement_id', $placement->id)
                ->where('role', 'mentor')
                ->whereNull('end_date')
                ->update(['end_date' => $effectiveDate]);

            PlacementAssignment::create([
                'placement_id' => $placement->id,
                'user_id' => $newMentor->user_id,
                'role' => 'mentor',
                'start_date' => $effectiveDate,
                'assigned_by' => $request->user()?->id,
            ]);

            $placement->update([
                'mentor_id' => $newMentor->id,
            ]);

            $placement->load(['siswa.user', 'perusahaan']);
            AuditLogger::record(
                $request->user(),
                'placement.mentor_changed',
                "Mengganti mentor industri {$placement->siswa?->user?->name} menjadi {$newMentor->user?->name}.",
                $placement,
                $placement->siswa?->user?->name,
                ['new_mentor_id' => $newMentor->id, 'reason' => $validated['reason']],
                $request
            );
        });

        return $this->successResponse(
            new PlacementResource($placement->fresh(['siswa.user', 'perusahaan', 'pklPeriod', 'teacher.user', 'mentor.user'])),
            'Mentor industri berhasil diperbarui.'
        );
    }

    public function transfer(TransferPlacementRequest $request, Placement $placement)
    {
        if ($placement->status !== 'active') {
            return $this->errorResponse('Hanya penempatan aktif yang dapat dipindahkan.', 422);
        }

        $newPlacement = DB::transaction(function () use ($request, $placement) {
            $data = $request->validated();

            $placement->update([
                'status' => 'moved',
                'end_date' => $data['transfer_date'],
                'reason' => $data['reason'],
            ]);

            PlacementAssignment::where('placement_id', $placement->id)
                ->whereNull('end_date')
                ->update(['end_date' => $data['transfer_date']]);

            $newPlacement = Placement::create([
                'siswa_id' => $placement->siswa_id,
                'pkl_period_id' => $placement->pkl_period_id,
                'perusahaan_id' => $data['new_perusahaan_id'],
                'teacher_id' => $data['new_teacher_id'] ?? $placement->teacher_id,
                'mentor_id' => $data['new_mentor_id'] ?? null,
                'start_date' => $data['transfer_date'],
                'status' => 'active',
            ]);

            $teacherId = $data['new_teacher_id'] ?? $placement->teacher_id;
            if ($teacherId) {
                $guru = Guru::find($teacherId);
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
                $mentor = Mentor::find($data['new_mentor_id']);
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

            $newPlacement->load(['siswa.user', 'perusahaan']);
            AuditLogger::record(
                $request->user(),
                'placement.transferred',
                "Memutasi {$newPlacement->siswa?->user?->name} ke {$newPlacement->perusahaan?->nama}.",
                $newPlacement,
                $newPlacement->siswa?->user?->name,
                ['old_placement_id' => $placement->id, 'reason' => $data['reason']],
                $request
            );

            return $newPlacement;
        });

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

        DB::transaction(function () use ($placement, $validated, $request) {
            $placement->update([
                'status' => 'terminated',
                'end_date' => $validated['end_date'],
                'reason' => $validated['reason'],
            ]);

            PlacementAssignment::where('placement_id', $placement->id)
                ->whereNull('end_date')
                ->update(['end_date' => $validated['end_date']]);

            $placement->load(['siswa.user', 'perusahaan']);
            AuditLogger::record(
                $request->user(),
                'placement.terminated',
                "Memutus penempatan {$placement->siswa?->user?->name} di {$placement->perusahaan?->nama}.",
                $placement,
                $placement->siswa?->user?->name,
                ['end_date' => $validated['end_date'], 'reason' => $validated['reason']],
                $request
            );
        });

        return $this->successResponse(null, 'Penempatan berhasil dihentikan.');
    }

    public function complete(Request $request, Placement $placement)
    {
        $validated = $request->validate([
            'end_date' => ['required', 'date'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        if ($placement->status !== 'active') {
            return $this->errorResponse('Hanya penempatan aktif yang dapat ditandai selesai.', 422);
        }

        DB::transaction(function () use ($placement, $validated, $request) {
            $placement->update([
                'status' => 'completed',
                'end_date' => $validated['end_date'],
                'reason' => $validated['reason'] ?? 'Masa PKL selesai.',
            ]);

            PlacementAssignment::where('placement_id', $placement->id)
                ->whereNull('end_date')
                ->update(['end_date' => $validated['end_date']]);

            $placement->load(['siswa.user', 'perusahaan']);
            AuditLogger::record(
                $request->user(),
                'placement.completed',
                "Menandai penempatan {$placement->siswa?->user?->name} di {$placement->perusahaan?->nama} selesai.",
                $placement,
                $placement->siswa?->user?->name,
                ['end_date' => $validated['end_date']],
                $request
            );
        });

        return $this->successResponse(
            new PlacementResource($placement->fresh(['siswa.user', 'perusahaan', 'pklPeriod', 'teacher.user', 'mentor.user'])),
            'Penempatan berhasil ditandai selesai.'
        );
    }
}
