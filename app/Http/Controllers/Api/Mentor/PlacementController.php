<?php

namespace App\Http\Controllers\Api\Mentor;

use App\Http\Controllers\Controller;
use App\Http\Resources\PlacementResource;
use App\Models\Placement;
use Illuminate\Http\Request;

class PlacementController extends Controller
{
    public function index(Request $request)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Profil mentor industri tidak ditemukan.'], 404);
        }

        $placements = Placement::where('mentor_id', $mentor->id)
            ->with([
                'siswa.user',
                'perusahaan',
                'teacher.user',
                'pklPeriod',
                'attendanceDays',
                'journals',
            ])
            ->orderByDesc('id')
            ->get();

        return PlacementResource::collection($placements);
    }
}
