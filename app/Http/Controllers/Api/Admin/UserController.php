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
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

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
            $token = Str::random(64);
            $tokenExpiresAt = now()->addHours(24);

            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'role' => $data['role'],
                'is_active' => $request->boolean('is_active', true),
                'activation_token' => $token,
                'activation_token_expires_at' => $tokenExpiresAt,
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

        AuditService::log(
            $request->user()->id,
            'admin.user.created',
            User::class,
            $user->id,
            $request->input('reason', null),
            null,
            null,
            $request
        );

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
        $before = $user->toArray();

        $data = $request->validated();

        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
            $user->tokens()->delete();
        }

        $user->update($data);

        $after = $user->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'admin.user.updated',
            User::class,
            $user->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($after),
            $request
        );

        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')), 'User berhasil diperbarui');
    }

    public function destroy(User $user)
    {
        $before = $user->toArray();

        DB::transaction(function () use ($user) {
            $user->update(['is_active' => false]);
            $user->tokens()->delete();
        });

        $after = $user->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'admin.user.deleted',
            User::class,
            $user->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($after),
            $request
        );

        return $this->successResponse(null, 'User berhasil dinonaktifkan dan token dibatalkan');
    }
}
