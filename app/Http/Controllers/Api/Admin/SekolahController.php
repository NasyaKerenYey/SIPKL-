<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\SekolahResource;
use App\Models\Sekolah;
use Illuminate\Http\Request;

class SekolahController extends BaseController
{
    public function index(Request $request)
    {
        $sekolahs = Sekolah::query()
            ->when($request->input('search'), fn ($q, $s) =>$q->where('nama', 'like', "%{$s}\%")->orWhere('npsn', 'like', "\%{$s}%"))
            ->orderBy('nama')
            ->paginate(15);

        return $this->paginateResponse(SekolahResource::collection($sekolahs), [
            'current_page' => $sekolahs->currentPage(),
            'last_page' => $sekolahs->lastPage(),
            'per_page' => $sekolahs->perPage(),
            'total' => $sekolahs->total(),
        ]);
    }

    public function store(Request $request)
    {
        $validated =$request->validate([
            'npsn' => ['required', 'string', 'max:20', 'unique:sekolahs,npsn'],
            'nama' => ['required', 'string', 'max:255'],
            'jenjang' => ['nullable', 'string', 'max:50'],
            'alamat' => ['nullable', 'string', 'max:500'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $sekolah = Sekolah::create([
            'npsn' => $validated['npsn'],
            'nama' => $validated['nama'],
            'jenjang' => $validated['jenjang'] ?? 'SMK',
            'alamat' => $validated['alamat'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return $this->successResponse(new SekolahResource($sekolah), 'Data sekolah berhasil dibuat', 201);
    }

    public function show(Sekolah $sekolah)
    {
        return $this->successResponse(new SekolahResource($sekolah));
    }

    public function update(Request $request, Sekolah$sekolah)
    {
        $validated =$request->validate([
            'npsn' => ['sometimes', 'string', 'max:20', 'unique:sekolahs,npsn,' . $sekolah->id],
            'nama' => ['sometimes', 'string', 'max:255'],
            'jenjang' => ['sometimes', 'nullable', 'string', 'max:50'],
            'alamat' => ['sometimes', 'nullable', 'string', 'max:500'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $sekolah->update($validated);

        return $this->successResponse(new SekolahResource($sekolah), 'Data sekolah berhasil diperbarui');
    }
}
