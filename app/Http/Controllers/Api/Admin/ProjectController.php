<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use Illuminate\Http\Request;

class ProjectController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahId = $this->userSchoolId($request);

        $projects = Project::with(['placement.pklPeriod', 'placement.siswa.user', 'placement.perusahaan', 'placement.mentor.user', 'placement.teacher.user', 'createdBy', 'updates.author'])
            ->when($sekolahId, function ($q) use ($sekolahId) {
                $q->whereHas('placement.pklPeriod', fn ($pq) => $pq->where('sekolah_id', $sekolahId));
            })
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->placement_id, fn ($q, $p) => $q->where('placement_id', $p))
            ->when($request->perusahaan_id, function ($q, $companyId) {
                $q->whereHas('placement', fn ($pq) => $pq->where('perusahaan_id', $companyId));
            })
            ->orderByDesc('created_at')
            ->paginate(30);

        return $this->paginateResponse(
            ProjectResource::collection($projects),
            [
                'current_page' => $projects->currentPage(),
                'last_page' => $projects->lastPage(),
                'per_page' => $projects->perPage(),
                'total' => $projects->total(),
            ]
        );
    }

    public function show(Request $request, Project $project)
    {
        $sekolahId = $this->userSchoolId($request);
        $project->load(['placement.pklPeriod', 'placement.siswa.user', 'placement.perusahaan', 'placement.mentor.user', 'placement.teacher.user', 'createdBy', 'updates.author', 'updates.evidence']);

        if ($sekolahId && $project->placement->pklPeriod->sekolah_id !== (int) $sekolahId) {
            return $this->errorResponse('Data proyek siswa tidak ditemukan.', 404);
        }

        return $this->successResponse(new ProjectResource($project));
    }
}
