<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\GuruResource;
use App\Models\Guru;
use Illuminate\Http\Request;

class GuruController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahId =$this->userSchoolId($request);$gurus = Guru::with('user')
            ->when($sekolahId, fn ($q) => $q->where('sekolah_id',$sekolahId))
            ->when($request->input('search'), function ($q,$s) {
                $q->where('nip', 'like', "\%{$s}%")
                    ->orWhereHas('user', fn ($uq) =>$uq->where('name', 'like', "%{$s}\%")->orWhere('email', 'like', "\%{$s}%"));
            })
            ->orderByDesc('id')
            ->paginate(15);

        return $this->paginateResponse(GuruResource::collection($gurus), [
            'current_page' => $gurus->currentPage(),
            'last_page' => $gurus->lastPage(),
            'per_page' => $gurus->perPage(),
            'total' => $gurus->total(),
        ]);
    }

    public function show(Guru $guru)
    {
        return $this->successResponse(new GuruResource($guru->load('user')));
    }

    public function update(Request $request, Guru$guru)
    {
        $validated =$request->validate([
            'nip' => ['sometimes', 'nullable', 'string', 'max:30'],
            'nuptk' => ['sometimes', 'nullable', 'string', 'max:30'],
            'no_telp' => ['sometimes', 'nullable', 'string', 'max:20'],
            'alamat' => ['sometimes', 'nullable', 'string', 'max:500'],
            'bidang_keahlian' => ['sometimes', 'nullable', 'string', 'max:150'],
        ]);

        $guru->update($validated);

        return $this->successResponse(new GuruResource($guru->fresh('user')), 'Data guru berhasil diperbarui');
    }
}
