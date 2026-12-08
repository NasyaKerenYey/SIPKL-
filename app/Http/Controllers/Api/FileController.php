<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AssessmentFinalization;
use App\Models\Attachment;
use App\Models\AttendanceDay;
use App\Models\DailyJournal;
use App\Models\LeaveRequest;
use App\Models\Placement;
use App\Models\ProjectUpdate;
use App\Models\User;
use App\Services\AttachmentService;
use Illuminate\Http\Request;

class FileController extends Controller
{
    public function __construct(private AttachmentService $attachmentService)
    {
    }

    public function show(Request $request, Attachment $attachment)
    {
        $user = $request->user();

        if (!$this->canAccess($user, $attachment)) {
            return response()->json(['message' => 'Berkas tidak ditemukan.'], 404);
        }

        if (!$this->attachmentService->exists($attachment)) {
            return response()->json(['message' => 'Berkas tidak ditemukan.'], 404);
        }

        return $this->attachmentService->streamResponse($attachment);
    }

    private function canAccess(User $user, Attachment $attachment): bool
    {
        $placement = $this->resolvePlacement($attachment);

        if ($attachment->ownable_type === AssessmentFinalization::class) {
            $finalization = AssessmentFinalization::with('assessment.placement.pklPeriod')
                ->find($attachment->ownable_id);

            if (!$finalization) {
                return false;
            }

            $placement = $finalization->assessment->placement;

            return match ($user->role) {
                'admin' => $this->adminInSchool($user, $placement),
                'guru' => $placement->teacher_id === $user->guru?->id,
                'mentor' => $placement->mentor_id === $user->mentor?->id,
                default => false,
            };
        }

        if ($placement) {
            return match ($user->role) {
                'admin' => $this->adminInSchool($user, $placement),
                'siswa' => $placement->siswa_id === $user->siswa?->id,
                'mentor' => $placement->mentor_id === $user->mentor?->id,
                'guru' => $placement->teacher_id === $user->guru?->id,
                default => false,
            };
        }

        return $attachment->uploader_id === $user->id || $user->role === 'admin';
    }

    private function resolvePlacement(Attachment $attachment): ?Placement
    {
        if (!$attachment->ownable_type || !$attachment->ownable_id) {
            return null;
        }

        return match ($attachment->ownable_type) {
            AttendanceDay::class => AttendanceDay::with('placement.pklPeriod')->find($attachment->ownable_id)?->placement,
            LeaveRequest::class => LeaveRequest::with('placement.pklPeriod')->find($attachment->ownable_id)?->placement,
            DailyJournal::class => DailyJournal::with('placement.pklPeriod')->find($attachment->ownable_id)?->placement,
            ProjectUpdate::class => ProjectUpdate::with('project.placement.pklPeriod')->find($attachment->ownable_id)?->project?->placement,
            default => null,
        };
    }

    private function adminInSchool(User $user, Placement $placement): bool
    {
        $schoolId = $user->admin?->sekolah_id;

        if (!$schoolId) {
            return true;
        }

        return $placement->pklPeriod?->sekolah_id === $schoolId;
    }
}
