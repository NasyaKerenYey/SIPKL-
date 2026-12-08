<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Resources\PlacementResource;
use App\Models\Placement;
use Illuminate\Http\Request;

class PlacementController extends Controller
{
    public function index(Request $request)
    {
        $guru = $request->user()->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $placements = Placement::where('teacher_id', $guru->id)
            ->with([
                'siswa.user',
                'perusahaan',
                'mentor.user',
                'pklPeriod',
                'attendanceDays',
                'journals',
            ])
            ->orderByDesc('id')
            ->get();

        return PlacementResource::collection($placements);
    }
}
