<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProjectRequest;
use App\Http\Requests\UpdateProjectRequest;
use App\Http\Resources\ProjectResource;
use App\Models\Placement;
use App\Models\Project;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'Anda belum memiliki penempatan PKL yang aktif.'], 404);
        }

        $projects = Project::where('placement_id', $activePlacement->id)
            ->with(['createdBy', 'updates.author'])
            ->orderByDesc('created_at')
            ->paginate(30);

        return ProjectResource::collection($projects);
    }

    public function store(StoreProjectRequest $request)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'Anda belum memiliki penempatan PKL yang aktif.'], 404);
        }

        $project = Project::create([
            'placement_id' => $activePlacement->id,
            'title' => $request->title,
            'description' => $request->description,
            'status' => 'planning',
            'created_by' => $user->id,
            'started_at' => $request->started_at,
        ]);

        return response()->json([
            'message' => 'Project created successfully',
            'data' => new ProjectResource($project->load(['createdBy'])),
        ], 201);
    }

    public function show(Request $request, Project $project)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $project->load(['placement', 'createdBy', 'updates.author', 'updates.evidence']);

        if ($project->placement->siswa_id !== $siswa->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json([
            'data' => new ProjectResource($project),
        ]);
    }

    public function update(UpdateProjectRequest $request, Project $project)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Profil siswa tidak ditemukan.'], 404);
        }

        $project->load('placement');

        if ($project->placement->siswa_id !== $siswa->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $data = $request->validated();

        if ($project->status === 'archived') {
            return response()->json(['message' => 'Proyek yang sudah diarsipkan tidak dapat diubah.'], 409);
        }

        $project->update($data);

        return response()->json([
            'message' => 'Project updated successfully',
            'data' => new ProjectResource($project->fresh(['createdBy', 'updates.author'])),
        ]);
    }
}
