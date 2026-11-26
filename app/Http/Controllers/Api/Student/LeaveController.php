<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreEarlyLeaveRequest;
use App\Http\Requests\StoreLeaveRequest;
use App\Http\Resources\EarlyLeaveRequestResource;
use App\Http\Resources\LeaveRequestResource;
use App\Models\AttendanceDay;
use App\Models\EarlyLeaveRequest;
use App\Models\LeaveRequest;
use App\Models\Placement;
use App\Services\AuditService;
use App\Services\LeaveService;
use Illuminate\Http\Request;

class LeaveController extends Controller
{
    public function __construct(private LeaveService $leaveService)
    {
    }

    public function index(Request $request)
    {
        $siswa = $request->user()->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $query = LeaveRequest::whereHas('placement', function ($q) use ($siswa) {
            $q->where('siswa_id', $siswa->id);
        })->with(['evidence', 'decisionBy']);

        if ($request->filled('placement_id')) {
            $query->where('placement_id', $request->integer('placement_id'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('category')) {
            $query->where('category', $request->input('category'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('local_date', '>=', $request->input('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('local_date', '<=', $request->input('date_to'));
        }

        $leaves = $query->orderByDesc('local_date')->paginate(30);

        return LeaveRequestResource::collection($leaves);
    }

    public function store(StoreLeaveRequest $request)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::with('pklPeriod')
            ->where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'No active placement found'], 404);
        }

        $created = $this->leaveService->submitLeaveRequest(
            $activePlacement,
            $user,
            $request->validated(),
            $request->file('evidence')
        );

        foreach ($created as $leaveRequest) {
            AuditService::log(
                $user->id,
                'student.leave_request.created',
                LeaveRequest::class,
                $leaveRequest->id,
                null,
                null,
                $this->sanitizeForAudit($leaveRequest->toArray()),
                $request
            );
        }

        if ($request->filled('local_date')) {
            return response()->json([
                'message' => 'Leave request submitted successfully',
                'data' => new LeaveRequestResource($created[0]),
            ], 201);
        }

        return response()->json([
            'message' => 'Leave requests submitted successfully',
            'data' => LeaveRequestResource::collection($created),
        ], 201);
    }

    public function show(Request $request, LeaveRequest $leaveRequest)
    {
        $siswa = $request->user()->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $leaveRequest->load(['placement', 'evidence', 'decisionBy']);

        if ($leaveRequest->placement->siswa_id !== $siswa->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json([
            'data' => new LeaveRequestResource($leaveRequest),
        ]);
    }

    public function destroy(Request $request, LeaveRequest $leaveRequest)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $leaveRequest->load('placement');

        if ($leaveRequest->placement->siswa_id !== $siswa->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $before = $this->sanitizeForAudit($leaveRequest->toArray());

        $this->leaveService->cancelLeaveRequest($leaveRequest);

        AuditService::log(
            $user->id,
            'student.leave_request.cancelled',
            LeaveRequest::class,
            $leaveRequest->id,
            null,
            $before,
            [],
            $request
        );

        return response()->json([
            'message' => 'Leave request cancelled successfully',
        ]);
    }

    public function indexEarlyLeave(Request $request)
    {
        $siswa = $request->user()->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $query = EarlyLeaveRequest::whereHas('placement', function ($q) use ($siswa) {
            $q->where('siswa_id', $siswa->id);
        })->with(['approvedBy']);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        $requests = $query->orderByDesc('date')->paginate(30);

        return EarlyLeaveRequestResource::collection($requests);
    }

    public function storeEarlyLeave(StoreEarlyLeaveRequest $request, AttendanceDay $attendanceDay)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activePlacement = Placement::where('siswa_id', $siswa->id)
            ->where('status', 'active')
            ->first();

        if (!$activePlacement) {
            return response()->json(['message' => 'No active placement found'], 404);
        }

        if ($attendanceDay->placement_id !== $activePlacement->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $earlyLeave = $this->leaveService->submitEarlyLeaveRequest(
            $attendanceDay,
            $request->validated()
        );

        AuditService::log(
            $user->id,
            'student.early_leave_request.created',
            EarlyLeaveRequest::class,
            $earlyLeave->id,
            null,
            null,
            $this->sanitizeForAudit($earlyLeave->toArray()),
            $request
        );

        return response()->json([
            'message' => 'Early leave request submitted successfully',
            'data' => new EarlyLeaveRequestResource($earlyLeave),
        ], 201);
    }

    public function destroyEarlyLeave(Request $request, EarlyLeaveRequest $earlyLeaveRequest)
    {
        $user = $request->user();
        $siswa = $user->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $earlyLeaveRequest->load('placement');

        if ($earlyLeaveRequest->placement->siswa_id !== $siswa->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $before = $this->sanitizeForAudit($earlyLeaveRequest->toArray());

        $this->leaveService->cancelEarlyLeaveRequest($earlyLeaveRequest);

        AuditService::log(
            $user->id,
            'student.early_leave_request.cancelled',
            EarlyLeaveRequest::class,
            $earlyLeaveRequest->id,
            null,
            $before,
            [],
            $request
        );

        return response()->json([
            'message' => 'Early leave request cancelled successfully',
        ]);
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
