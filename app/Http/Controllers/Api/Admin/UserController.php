<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Siswa;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserController extends BaseController
{
    public function index(Request $request)
    {
        $users = User::with('siswa', 'guru', 'mentor', 'admin')
            ->when($request->input('search'), fn($q, $s) => $q->where('name', 'like', "%{$s}%")->orWhere('email', 'like', "%{$s}%"))
            ->when($request->input('role'), fn($q, $r) => $q->where('role', $r))
            ->paginate(15);

        return $this->paginateResponse(
            UserResource::collection($users),
            [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
            ]
        );
    }

    public function store(StoreUserRequest $request)
    {
        $data = $request->validated();

        $user = DB::transaction(function () use ($data, $request) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'role' => $data['role'],
                'is_active' => $request->boolean('is_active', true),
            ]);

            match ($user->role) {
                'siswa' => Siswa::create([
                    'user_id' => $user->id,
                    'nisn' => $data['nisn'],
                    'sekolah_id' => $data['sekolah_id'],
                    'kelas' => $data['kelas'],
                    'jurusan' => $data['jurusan'] ?? null,
                    'no_telp' => $data['no_telp'] ?? null,
                    'alamat' => $data['alamat'] ?? null,
                ]),
                'guru' => Guru::create([
                    'user_id' => $user->id,
                    'nip' => $data['nip'] ?? null,
                    'nuptk' => $data['nuptk'] ?? null,
                    'sekolah_id' => $data['sekolah_id'],
                    'no_telp' => $data['no_telp'] ?? null,
                    'alamat' => $data['alamat'] ?? null,
                    'bidang_keahlian' => $data['bidang_keahlian'] ?? null,
                ]),
                'mentor' => Mentor::create([
                    'user_id' => $user->id,
                    'perusahaan_id' => $data['perusahaan_id'],
                    'nomor_surat_balasan' => $data['nomor_surat_balasan'],
                    'jabatan' => $data['jabatan'] ?? null,
                    'no_telp' => $data['no_telp'] ?? null,
                ]),
            };

            return $user;
        });

        return $this->successResponse(
            new UserResource($user->load('siswa', 'guru', 'mentor')),
            'User berhasil dibuat',
            201
        );
    }

    public function show(User $user)
    {
        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')));
    }

    public function update(UpdateUserRequest $request, User $user)
    {
        $data = $request->validated();
        
        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
            $user->tokens()->delete();
        }
        
        $user->update($data);

        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')), 'User berhasil diperbarui');
    }

    public function destroy(User $user)
    {
        DB::transaction(function () use ($user) {
            $user->update(['is_active' => false]);
            $user->tokens()->delete();
        });

        return $this->successResponse(null, 'User berhasil dinonaktifkan dan token dibatalkan');
    }
}
