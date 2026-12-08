<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProjectUpdateRequest;
use App\Http\Resources\ProjectUpdateResource;
use App\Models\Attachment;
use App\Models\Placement;
use App\Models\Project;
use App\Services\AttachmentService;
use Illuminate\Http\Request;

class ProjectUpdateController extends Controller
{
    public function __construct(private AttachmentService $attachmentService)
    {
    }

    public function store(StoreProjectUpdateRequest $request, Project $project)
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

        if ($project->status === 'archived') {
            return response()->json(['message' => 'Tidak dapat menambahkan progres pada proyek yang sudah diarsipkan.'], 409);
        }

        $evidenceId = null;

        if ($request->hasFile('evidence')) {
            $attachment = $this->attachmentService->store(
                $request->file('evidence'),
                $user->id,
                Project::class,
                $project->id
            );
            $evidenceId = $attachment->id;
        }

        $update = \App\Models\ProjectUpdate::create([
            'project_id' => $project->id,
            'author_id' => $user->id,
            'date' => $request->date,
            'progress_percent' => $request->progress_percent,
            'note' => $request->note,
            'evidence_id' => $evidenceId,
            'status' => 'submitted',
        ]);

        return response()->json([
            'message' => 'Progres proyek berhasil ditambahkan.',
            'data' => new ProjectUpdateResource($update->load(['author', 'evidence'])),
        ], 201);
    }
}
