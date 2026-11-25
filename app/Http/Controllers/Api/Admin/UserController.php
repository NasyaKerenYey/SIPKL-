<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserController extends BaseController
{
    public function index(Request $request)
    {
        $users = User::with('siswa', 'guru', 'mentor.perusahaan', 'admin')
            ->when($request->input('search'), function ($q, $s) {
                $q->where(function ($sub) use ($s) {
                    $sub->where('name', 'like', "%{$s}%")
                        ->orWhere('email', 'like', "%{$s}%")
                        ->orWhereHas('siswa', fn ($sq) => $sq->where('nisn', 'like', "%{$s}%")->orWhere('nis', 'like', "%{$s}%"))
                        ->orWhereHas('guru', fn ($gq) => $gq->where('nip', 'like', "%{$s}%"));
                });
            })
            ->when($request->input('role'), fn ($q, $r) => $q->where('role', $r))
            ->when($request->has('is_active') && $request->input('is_active') !== '', function ($q) use ($request) {
                $q->where('is_active', filter_var($request->input('is_active'), FILTER_VALIDATE_BOOLEAN));
            })
            ->orderByDesc('id')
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
        $temporaryPassword = $this->generateTemporaryPassword();
        $sekolahId = $this->userSchoolId($request) ?? Sekolah::query()->value('id');

        if (in_array($data['role'], ['siswa', 'guru'], true) && !$sekolahId) {
            return $this->errorResponse('Data sekolah belum dikonfigurasi pada sistem.', 422);
        }

        $user = DB::transaction(function () use ($data, $temporaryPassword, $sekolahId, $request) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($temporaryPassword),
                'role' => $data['role'],
                'is_active' => $data['is_active'] ?? true,
                'must_change_password' => true,
            ]);

            if ($data['role'] === 'siswa') {
                Siswa::create([
                    'user_id' => $user->id,
                    'nis' => $data['nisn'],
                    'nisn' => $data['nisn'],
                    'sekolah_id' => $sekolahId,
                    'jurusan' => $data['jurusan'] ?? 'Umum',
                    'kelas' => $data['kelas'],
                    'no_telp' => $data['no_telp'] ?? null,
                    'alamat' => $data['alamat'] ?? null,
                ]);
            } elseif ($data['role'] === 'guru') {
                Guru::create([
                    'user_id' => $user->id,
                    'nip' => $data['nip'] ?? null,
                    'nuptk' => $data['nuptk'] ?? null,
                    'sekolah_id' => $sekolahId,
                    'no_telp' => $data['no_telp'] ?? null,
                    'alamat' => $data['alamat'] ?? null,
                    'bidang_keahlian' => $data['bidang_keahlian'] ?? null,
                ]);
            } elseif ($data['role'] === 'mentor') {
                Mentor::create([
                    'user_id' => $user->id,
                    'perusahaan_id' => $data['perusahaan_id'],
                    'nomor_surat_balasan' => $data['nomor_surat_balasan'],
                    'jabatan' => $data['jabatan'] ?? null,
                    'no_telp' => $data['no_telp'] ?? null,
                ]);
            }

            AuditLogger::record(
                $request->user(),
                'user.created',
                "Menerbitkan akun baru untuk {$user->name} ({$user->role}).",
                $user,
                "{$user->name} <{$user->email}>",
                ['role' => $user->role],
                $request
            );

            return $user;
        });

        return $this->successResponse([
            'user' => new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')),
            'temporary_password' => $temporaryPassword,
        ], 'Akun berhasil diterbitkan. Simpan kata sandi sementara karena hanya ditampilkan sekali.', 201);
    }

    public function show(User $user)
    {
        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor.perusahaan', 'admin')));
    }

    public function update(UpdateUserRequest $request, User $user)
    {
        if ($user->role === 'admin') {
            return $this->errorResponse('Akun Admin tidak dapat diubah melalui manajemen akun pengguna.', 403);
        }

        $data = $request->validated();

        DB::transaction(function () use ($user, $data, $request) {
            $userFields = array_intersect_key($data, array_flip(['name', 'email', 'is_active']));
            if (!empty($userFields)) {
                $user->update($userFields);
            }

            if ($user->role === 'siswa' && $user->siswa) {
                $siswaFields = array_intersect_key($data, array_flip(['nisn', 'kelas', 'jurusan', 'no_telp', 'alamat']));
                if (isset($siswaFields['nisn'])) {
                    $siswaFields['nis'] = $siswaFields['nisn'];
                }
                if (!empty($siswaFields)) {
                    $user->siswa->update($siswaFields);
                }
            } elseif ($user->role === 'guru' && $user->guru) {
                $guruFields = array_intersect_key($data, array_flip(['nip', 'nuptk', 'bidang_keahlian', 'no_telp', 'alamat']));
                if (!empty($guruFields)) {
                    $user->guru->update($guruFields);
                }
            } elseif ($user->role === 'mentor' && $user->mentor) {
                $mentorFields = array_intersect_key($data, array_flip(['perusahaan_id', 'nomor_surat_balasan', 'jabatan', 'no_telp']));
                if (!empty($mentorFields)) {
                    $user->mentor->update($mentorFields);
                }
            }

            AuditLogger::record(
                $request->user(),
                'user.updated',
                "Memperbarui data akun {$user->name} ({$user->role}).",
                $user,
                "{$user->name} <{$user->email}>",
                ['updated_fields' => array_keys($data)],
                $request
            );
        });

        return $this->successResponse(
            new UserResource($user->fresh()->load('siswa', 'guru', 'mentor.perusahaan', 'admin')),
            'Data pengguna berhasil diperbarui'
        );
    }

    public function resetPassword(Request $request, User $user)
    {
        if ($user->role === 'admin') {
            return $this->errorResponse('Kata sandi akun Admin tidak dapat direset melalui antarmuka ini.', 403);
        }

        $temporaryPassword = $this->generateTemporaryPassword();

        DB::transaction(function () use ($user, $temporaryPassword, $request) {
            $user->update([
                'password' => Hash::make($temporaryPassword),
                'must_change_password' => true,
            ]);

            $user->tokens()->delete();

            AuditLogger::record(
                $request->user(),
                'user.password_reset',
                "Mereset kata sandi sementara untuk {$user->name} ({$user->role}).",
                $user,
                "{$user->name} <{$user->email}>",
                [],
                $request
            );
        });

        return $this->successResponse([
            'user' => new UserResource($user->fresh()),
            'temporary_password' => $temporaryPassword,
        ], 'Kata sandi berhasil direset. Salin kata sandi sementara karena hanya ditampilkan satu kali.');
    }

    public function toggleStatus(Request $request, User $user)
    {
        if ($user->role === 'admin' || $user->id === $request->user()?->id) {
            return $this->errorResponse('Status akun Admin tidak dapat dinonaktifkan.', 403);
        }

        $nextStatus = !$user->is_active;

        DB::transaction(function () use ($user, $nextStatus, $request) {
            $user->update(['is_active' => $nextStatus]);

            if (!$nextStatus) {
                $user->tokens()->delete();
            }

            $label = $nextStatus ? 'Mengaktifkan kembali' : 'Menonaktifkan';
            AuditLogger::record(
                $request->user(),
                $nextStatus ? 'user.activated' : 'user.deactivated',
                "{$label} akun {$user->name} ({$user->role}).",
                $user,
                "{$user->name} <{$user->email}>",
                ['is_active' => $nextStatus],
                $request
            );
        });

        return $this->successResponse(
            new UserResource($user->fresh()),
            $nextStatus ? 'Akun pengguna berhasil diaktifkan.' : 'Akun pengguna berhasil dinonaktifkan.'
        );
    }

    private function generateTemporaryPassword(): string
    {
        return 'PKL-' . Str::upper(Str::random(4)) . random_int(1000, 9999);
    }
}
