<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\SiswaResource;
use App\Models\Siswa;
use Illuminate\Http\Request;

class SiswaController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahId =$this->userSchoolId($request);$siswas = Siswa::with('user')
            ->when($sekolahId, fn ($q) => $q->where('sekolah_id',$sekolahId))
            ->when($request->input('search'), function ($q,$s) {
                $q->where('nisn', 'like', "\%{$s}%")
                    ->orWhere('nis', 'like', "%{$s}%")
                    ->orWhere('kelas', 'like', "%{$s}%")
                    ->orWhereHas('user', fn ($uq) =>$uq->where('name', 'like', "%{$s}\%")->orWhere('email', 'like', "\%{$s}%"));
            })
            ->orderByDesc('id')
            ->paginate(15);

        return $this->paginateResponse(SiswaResource::collection($siswas), [
            'current_page' => $siswas->currentPage(),
            'last_page' => $siswas->lastPage(),
            'per_page' => $siswas->perPage(),
            'total' => $siswas->total(),
        ]);
    }

    public function show(Siswa $siswa)
    {
        return $this->successResponse(new SiswaResource($siswa->load('user')));
    }

    public function update(Request $request, Siswa$siswa)
    {
        $validated =$request->validate([
            'nisn' => ['sometimes', 'digits:10', 'unique:siswas,nisn,' . $siswa->id],
            'kelas' => ['sometimes', 'string', 'max:50'],
            'jurusan' => ['sometimes', 'nullable', 'string', 'max:100'],
            'no_telp' => ['sometimes', 'nullable', 'string', 'max:20'],
            'alamat' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        if (isset($validated['nisn'])) {
            $validated['nis'] =$validated['nisn'];
        }

        $siswa->update($validated);

        return $this->successResponse(new SiswaResource($siswa->fresh('user')), 'Data siswa berhasil diperbarui');
    }
}
