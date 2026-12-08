<?php

namespace App\Http\Controllers\Api\Company;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $query = Project::whereHas('placement', fn ($q) => $q->where('perusahaan_id', $perusahaan->id))
            ->with(['placement.siswa.user', 'placement.perusahaan', 'createdBy', 'updates.author']);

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
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $project->load(['placement.siswa.user', 'placement.perusahaan', 'createdBy', 'updates.author', 'updates.evidence']);

        if ((int) $project->placement->perusahaan_id !== (int) $perusahaan->id) {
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

        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $project->load(['placement', 'updates']);

        if ((int) $project->placement->perusahaan_id !== (int) $perusahaan->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($project->placement->status !== 'active') {
            return response()->json(['message' => 'Penempatan siswa sudah tidak aktif.'], 403);
        }

        if ($project->status === 'completed') {
            return response()->json(['message' => 'Proyek sudah disetujui.'], 409);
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
            'message' => 'Review proyek berhasil disimpan.',
            'data' => new ProjectResource($project->fresh(['placement.siswa.user', 'placement.perusahaan', 'createdBy', 'updates.author'])),
        ]);
    }
}