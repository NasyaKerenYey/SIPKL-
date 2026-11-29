<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Resources\AssessmentResource;
use App\Models\Assessment;
use Illuminate\Http\Request;

class AssessmentController extends Controller
{
    public function index(Request $request)
    {
        $siswa = $request->user()->siswa;

        if (!$siswa) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $assessments = Assessment::whereHas('placement', function ($q) use ($siswa) {
            $q->where('siswa_id', $siswa->id);
        })
            ->where(function ($q) {
                $q->whereIn('status', ['released', 'finalized'])
                  ->orWhereHas('scores');
            })
            ->with(['placement.perusahaan', 'placement.mentor.user', 'placement.teacher.user', 'placement.pklPeriod', 'scheme', 'scores.evaluator', 'finalizer'])
            ->orderByDesc('id')
            ->paginate(15);

        return AssessmentResource::collection($assessments);
    }
}
