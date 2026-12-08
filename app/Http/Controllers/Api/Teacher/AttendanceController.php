<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Resources\AttendanceDayResource;
use App\Models\AttendanceDay;
use App\Models\Guru;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $guru = $user->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $query = AttendanceDay::query()
            ->whereHas('placement', function ($q) use ($guru) {
                $q->where('teacher_id', $guru->id);
            })
            ->with(['placement.siswa.user', 'placement.perusahaan']);

        if ($request->has('local_date')) {
            $query->whereDate('local_date', $request->local_date);
        }

        if ($request->has('review_status')) {
            $query->where('review_status', $request->review_status);
        }

        if ($request->has('daily_status')) {
            $query->where('daily_status', $request->daily_status);
        }

        $attendances = $query->orderBy('local_date', 'desc')
            ->paginate(30);

        return AttendanceDayResource::collection($attendances);
    }
}
