<?php

namespace App\Http\Controllers\Api\Mentor;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProjectResource;
use App\Models\Placement;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $query = Project::whereHas('placement', function ($q) use ($mentor) {
            $q->where('mentor_id', $mentor->id)
                ->where('perusahaan_id', $mentor->perusahaan_id);
        })->with(['placement.siswa.user', 'placement.perusahaan', 'createdBy', 'updates.author']);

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
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $project->load(['placement.siswa.user', 'placement.perusahaan', 'createdBy', 'updates.author', 'updates.evidence']);

        if (
            $project->placement->mentor_id !== $mentor->id
            || $project->placement->perusahaan_id !== $mentor->perusahaan_id
        ) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

                return response()->json([
            'data' => new ProjectResource($project),
        ]);
    }

    public function review(Request $request, Project $project)
    {
        $validated = $request->validate([
            'decision' => ['required', 'in:approved,revision_required'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        $user = $request->user();
        $mentor = $user->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $project->load(['placement', 'updates']);

        if (
            $project->placement->mentor_id !== $mentor->id
            || $project->placement->perusahaan_id !== $mentor->perusahaan_id
        ) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($project->placement->status !== 'active') {
            return response()->json(['message' => 'Status penempatan siswa sudah tidak aktif.'], 403);
        }

        if ($project->status === 'completed') {
            return response()->json(['message' => 'Proyek ini sudah disetujui sebelumnya.'], 409);
        }

        DB::transaction(function () use ($project, $validated) {
            $approved = $validated['decision'] === 'approved';
            $project->update([
                'status' => $approved ? 'completed' : 'active',
                'completed_at' => $approved ? now()->toDateString() : null,
            ]);

            if ($approved) {
                $project->updates()
                    ->where('status', '!=', 'approved')
                    ->update(['status' => 'approved']);
            }
        });

        return response()->json([
            'message' => 'Project review submitted',
            'data' => new ProjectResource($project->fresh(['placement.siswa.user', 'placement.perusahaan', 'createdBy', 'updates.author'])),
        ]);
    }
}
