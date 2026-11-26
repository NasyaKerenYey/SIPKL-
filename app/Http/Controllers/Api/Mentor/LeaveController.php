<?php

namespace App\Http\Controllers\Api\Mentor;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\DecideEarlyLeaveRequest;
use App\Http\Requests\DecideLeaveRequest;
use App\Http\Resources\EarlyLeaveRequestResource;
use App\Http\Resources\LeaveRequestResource;
use App\Models\EarlyLeaveRequest;
use App\Models\LeaveRequest;
use App\Services\AuditService;
use App\Services\LeaveService;
use Illuminate\Http\Request;

class LeaveController extends BaseController
{
    public function __construct(private LeaveService $leaveService)
    {
    }

    public function index(Request $request)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $query = LeaveRequest::whereHas('placement', function ($q) use ($mentor) {
            $q->where('mentor_id', $mentor->id)
                ->where('perusahaan_id', $mentor->perusahaan_id);
        })->with(['placement.siswa.user', 'placement.perusahaan', 'evidence', 'decisionBy']);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('category')) {
            $query->where('category', $request->input('category'));
        }

        if ($request->filled('local_date')) {
            $query->whereDate('local_date', $request->input('local_date'));
        }

        if ($request->filled('placement_id')) {
            $query->where('placement_id', $request->integer('placement_id'));
        }

        $leaves = $query->orderByDesc('local_date')->paginate(30);

        return LeaveRequestResource::collection($leaves);
    }

    public function show(Request $request, LeaveRequest $leaveRequest)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $leaveRequest->load(['placement.siswa.user', 'placement.perusahaan', 'evidence', 'decisionBy']);

        if (
            $leaveRequest->placement->mentor_id !== $mentor->id
            || $leaveRequest->placement->perusahaan_id !== $mentor->perusahaan_id
        ) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json([
            'data' => new LeaveRequestResource($leaveRequest),
        ]);
    }

    public function decide(DecideLeaveRequest $request, LeaveRequest $leaveRequest)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $leaveRequest->load('placement');

        if (
            $leaveRequest->placement->mentor_id !== $mentor->id
            || $leaveRequest->placement->perusahaan_id !== $mentor->perusahaan_id
        ) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $before = $leaveRequest->toArray();

        $decided = $this->leaveService->decideLeaveRequest(
            $leaveRequest,
            $request->user(),
            $request->input('decision'),
            $request->input('decision_reason')
        );

        $after = $decided->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'mentor.leave_request.decided',
            LeaveRequest::class,
            $leaveRequest->id,
            $request->input('decision_reason'),
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Leave request decision recorded',
            'data' => new LeaveRequestResource($decided),
        ]);
    }

    public function indexEarlyLeave(Request $request)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $query = EarlyLeaveRequest::whereHas('placement', function ($q) use ($mentor) {
            $q->where('mentor_id', $mentor->id)
                ->where('perusahaan_id', $mentor->perusahaan_id);
        })->with(['placement.siswa.user', 'placement.perusahaan', 'approvedBy']);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('date')) {
            $query->whereDate('date', $request->input('date'));
        }

        if ($request->filled('placement_id')) {
            $query->where('placement_id', $request->integer('placement_id'));
        }

        $earlyLeaves = $query->orderByDesc('date')->paginate(30);

        return EarlyLeaveRequestResource::collection($earlyLeaves);
    }

    public function decideEarlyLeave(DecideEarlyLeaveRequest $request, EarlyLeaveRequest $earlyLeaveRequest)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $earlyLeaveRequest->load('placement');

        if (
            $earlyLeaveRequest->placement->mentor_id !== $mentor->id
            || $earlyLeaveRequest->placement->perusahaan_id !== $mentor->perusahaan_id
        ) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $before = $earlyLeaveRequest->toArray();

        $decided = $this->leaveService->decideEarlyLeaveRequest(
            $earlyLeaveRequest,
            $request->user(),
            $request->input('decision'),
            $request->input('decision_reason')
        );

        $after = $decided->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'mentor.early_leave_request.decided',
            EarlyLeaveRequest::class,
            $earlyLeaveRequest->id,
            $request->input('decision_reason'),
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Early leave request decision recorded',
            'data' => new EarlyLeaveRequestResource($decided),
        ]);
    }
}
