<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\MentorResource;
use App\Models\Mentor;
use Illuminate\Http\Request;

class MentorController extends BaseController
{
    public function index(Request $request)
    {
        $mentors = Mentor::with(['user', 'perusahaan'])
            ->when($request->input('perusahaan_id'), fn ($q,$c) => $q->where('perusahaan_id',$c))
            ->when($request->input('search'), function ($q, $s) {$q->whereHas('user', fn ($uq) =>$uq->where('name', 'like', "%{$s}\%")->orWhere('email', 'like', "\%{$s}%"));
            })
            ->orderByDesc('id')
            ->paginate(15);

        return $this->paginateResponse(MentorResource::collection($mentors), [
            'current_page' => $mentors->currentPage(),
            'last_page' => $mentors->lastPage(),
            'per_page' => $mentors->perPage(),
            'total' => $mentors->total(),
        ]);
    }

    public function show(Mentor $mentor)
    {
        return $this->successResponse(new MentorResource($mentor->load(['user', 'perusahaan'])));
    }

    public function update(Request $request, Mentor$mentor)
    {
        $validated =$request->validate([
            'perusahaan_id' => ['sometimes', 'exists:perusahaans,id'],
            'jabatan' => ['sometimes', 'nullable', 'string', 'max:100'],
            'no_telp' => ['sometimes', 'nullable', 'string', 'max:20'],
            'nomor_surat_balasan' => ['sometimes', 'nullable', 'string', 'max:100'],
        ]);

        $mentor->update($validated);

        return $this->successResponse(new MentorResource($mentor->fresh(['user', 'perusahaan'])), 'Data mentor berhasil diperbarui');
    }
}
