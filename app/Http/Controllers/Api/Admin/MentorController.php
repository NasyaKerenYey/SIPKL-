<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreMentorRequest;
use App\Http\Requests\UpdateMentorRequest;
use App\Http\Resources\MentorResource;
use App\Models\Mentor;
use App\Services\AuditService;
use Illuminate\Http\Request;

class MentorController extends BaseController
{
    public function index(Request $request)
    {
        $mentors = Mentor::with(['user', 'perusahaan'])
            ->when($request->input('perusahaan_id'), fn ($query, $perusahaanId) => $query->where('perusahaan_id', $perusahaanId))
            ->when($request->input('search'), function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('nomor_surat_balasan', 'like', "%{$search}%")
                        ->orWhere('jabatan', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($userQuery) => $userQuery
                            ->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%"));
                });
            })
            ->paginate($request->integer('per_page', 15));

        return $this->paginateResponse(MentorResource::collection($mentors), [
            'current_page' => $mentors->currentPage(),
            'last_page' => $mentors->lastPage(),
            'per_page' => $mentors->perPage(),
            'total' => $mentors->total(),
        ]);
    }

    public function store(StoreMentorRequest $request)
    {
        $mentor = Mentor::create($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.mentor.created',
            Mentor::class,
            $mentor->id,
            $request->input('reason', null),
            null,
            null,
            $request
        );

        return $this->successResponse(
            new MentorResource($mentor->load(['user', 'perusahaan'])),
            'Profil mentor berhasil dibuat',
            201
        );
    }

    public function show(Mentor $mentor)
    {
        return $this->successResponse(new MentorResource($mentor->load(['user', 'perusahaan'])));
    }

    public function update(UpdateMentorRequest $request, Mentor $mentor)
    {
        $before = $mentor->toArray();
        $mentor->update($request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.mentor.updated',
            Mentor::class,
            $mentor->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($mentor->fresh()->toArray()),
            $request
        );

        return $this->successResponse(
            new MentorResource($mentor->fresh()->load(['user', 'perusahaan'])),
            'Profil mentor berhasil diperbarui'
        );
    }

    public function destroy(Request $request, Mentor $mentor)
    {
        $before = $mentor->toArray();
        $mentor->delete();

        AuditService::log(
            $request->user()->id,
            'admin.mentor.deleted',
            Mentor::class,
            $mentor->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            [],
            $request
        );

        return $this->successResponse(null, 'Profil mentor berhasil dihapus');
    }
}
