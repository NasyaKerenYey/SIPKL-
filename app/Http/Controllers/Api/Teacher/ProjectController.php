<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $guru = $user->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $query = Project::whereHas('placement', function ($q) use ($guru) {
            $q->where('teacher_id', $guru->id);
        })->with(['placement.siswa.user', 'placement.perusahaan', 'placement.mentor.user', 'createdBy', 'updates.author']);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('placement_id')) {
            $query->where('placement_id', $request->integer('placement_id'));
        }

        $projects = $query->orderByDesc('created_at')->paginate(30);

        return ProjectResource::collection($projects);
    }

    public function show(Request $request, Project $project)
    {
        $user = $request->user();
        $guru = $user->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $project->load(['placement.siswa.user', 'placement.perusahaan', 'placement.mentor.user', 'createdBy', 'updates.author', 'updates.evidence']);

        if ($project->placement->teacher_id !== $guru->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json([
            'data' => new ProjectResource($project),
        ]);
    }
}
