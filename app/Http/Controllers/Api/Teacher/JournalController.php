<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Resources\DailyJournalResource;
use App\Models\DailyJournal;
use App\Models\Guru;
use Illuminate\Http\Request;

class JournalController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $guru = $user->guru;

        if (!$guru) {
            return response()->json(['message' => 'Profil guru pembimbing tidak ditemukan.'], 404);
        }

        $query = DailyJournal::query()
            ->whereHas('placement', function ($q) use ($guru) {
                $q->where('teacher_id', $guru->id);
            })
            ->with(['placement.siswa.user', 'reviewer', 'reviews']);

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('local_date')) {
            $query->whereDate('local_date', $request->local_date);
        }

        $journals = $query->orderBy('local_date', 'desc')
            ->paginate(30);

        return DailyJournalResource::collection($journals);
    }
}
