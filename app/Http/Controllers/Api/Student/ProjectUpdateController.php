<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProjectUpdateRequest;
use App\Http\Resources\ProjectUpdateResource;
use App\Models\Attachment;
use App\Models\Placement;
use App\Models\Project;
use App\Services\AttachmentService;
use App\Services\AuditService;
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
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $project->load('placement');

        if ($project->placement->siswa_id !== $siswa->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($project->status === 'archived') {
            return response()->json(['message' => 'Cannot add updates to archived project'], 409);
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

        AuditService::log(
            $user->id,
            'student.project_update.created',
            \App\Models\ProjectUpdate::class,
            $update->id,
            null,
            null,
            $this->sanitizeForAudit($update->toArray()),
            $request
        );

        return response()->json([
            'message' => 'Project update created successfully',
            'data' => new ProjectUpdateResource($update->load(['author', 'evidence'])),
        ], 201);
    }

    protected function sanitizeForAudit(array $data): array
    {
        $sensitiveKeys = [
            'password', 'remember_token', 'activation_token', 'nisn', 'nip', 'nuptk', 'nik',
            'check_in_lat', 'check_in_lng', 'check_out_lat', 'check_out_lng', 'latitude', 'longitude',
        ];

        foreach ($sensitiveKeys as $key) {
            if (isset($data[$key])) {
                $data[$key] = '[REDACTED]';
            }
        }

        return $data;
    }
}
