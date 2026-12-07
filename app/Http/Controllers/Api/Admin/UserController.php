<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;

use App\Services\AuditLogger;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\Admin;
use App\Models\User;
use App\Models\Siswa;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Sekolah;

use App\Http\Controllers\ApiBaseController;
use App\Http\RequestsStoreUserRequest;
use App\Http\RequestsUpdateUserRequest;
use App\Http\Resources\UserResource;
use App\ModelsGuru;
use App\ModelsMentor;
use App\ModelsSekolah;
use App\ModelsSiswa;
use App\ModelsUser;
use App\ServicesAuditLogger;
use Illuminate\HttpRequest;
use Illuminate\Support\FacadesDB;
use Illuminate\Support\FacadesHash;
use Illuminate\Support\FacadesValidator;
use Illuminate\SupportStr;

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
        $isSiswa = $data['role'] === 'siswa';
        $oneTimeSecret = $isSiswa ? $this->generateActivationCode() : $this->generateTemporaryPassword();
        $expiresAt = $isSiswa ? now()->addDays(14) : null;
        $sekolahId = $this->userSchoolId($request) ?? Sekolah::query()->value('id');

        if (!$sekolahId && $data['role'] === 'admin') {
            $sekolahId = Sekolah::firstOrCreate(
                ['nama' => 'SMK Negeri 2 Pekanbaru'],
                ['alamat' => '-']
            )->id;
        }

        if (in_array($data['role'], ['siswa', 'guru'], true) && !$sekolahId) {
            return $this->errorResponse('Data sekolah belum dikonfigurasi pada sistem.', 422);
        }

        $user = DB::transaction(function () use ($data, $isSiswa, $oneTimeSecret, $expiresAt, $sekolahId, $request) {
            $user = User::create([
                'name' => $data['name'],
                'email' => strtolower(trim($data['email'])),
                'password' => $isSiswa ? Hash::make(Str::random(32)) : Hash::make($oneTimeSecret),
                'role' => $data['role'],
                'is_active' => $data['is_active'] ?? true,
                'must_change_password' => true,
                'activation_code_hash' => $isSiswa ? Hash::make($oneTimeSecret) : null,
                'activation_expires_at' => $expiresAt,
                'activated_at' => null,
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
            } elseif ($data['role'] === 'admin') {
                Admin::create([
                    'user_id' => $user->id,
                    'sekolah_id' => $sekolahId,
                    'jabatan' => !empty($data['jabatan']) ? $data['jabatan'] : 'Admin Pokja PKL',
                    'no_telp' => $data['no_telp'] ?? null,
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

        $payload = [
            'user' => new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')),
            'temporary_password' => $oneTimeSecret,
        ];

        if ($isSiswa) {
            $payload['activation_code'] = $oneTimeSecret;
            $payload['activation_expires_at'] = $expiresAt->toIso8601String();
        }

        $msg = $isSiswa
            ? 'Akun siswa berhasil diterbitkan. Salin Kode Aktivasi (berlaku 14 hari) karena hanya ditampilkan satu kali.'
            : 'Akun berhasil diterbitkan. Simpan kata sandi sementara karena hanya ditampilkan sekali.';

        return $this->successResponse($payload, $msg, 201);
    }

    public function importSiswaCsv(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt', 'max:2048'],
        ]);

        $sekolahId = $this->userSchoolId($request) ?? Sekolah::query()->value('id');
        if (!$sekolahId) {
            return $this->errorResponse('Data sekolah belum dikonfigurasi pada sistem.', 422);
        }

        $path = $request->file('file')->getRealPath();
        $rawLines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

        if (!$rawLines || count($rawLines) < 2) {
            return $this->errorResponse('File CSV kosong atau tidak memiliki baris data siswa.', 422);
        }

        // Deteksi otomatis pemisah koma (,) atau titik koma (;)
        $firstLine = preg_replace('/^ï»¿/', '', $rawLines[0]);
        $delimiter = substr_count($firstLine, ';') > substr_count($firstLine, ',') ? ';' : ',';

        $headers = array_map(
            fn ($h) => strtolower(trim(preg_replace('/^ï»¿/', '', $h))),
            str_getcsv($firstLine, $delimiter)
        );

        $created = [];
        $errors = [];
        $expiresAt = now()->addDays(14);

        foreach (array_slice($rawLines, 1) as $idx => $line) {
            $rowNumber = $idx + 2;
            $cols = str_getcsv($line, $delimiter);
            if (count(array_filter($cols, fn ($v) => trim((string) $v) !== '')) === 0) {
                continue;
            }

            $rowAssoc = [];
            foreach ($headers as $colIdx => $key) {
                $rowAssoc[$key] = isset($cols[$colIdx]) ? trim($cols[$colIdx]) : '';
            }

            $candidate = [
                'name' => $rowAssoc['nama'] ?? $rowAssoc['name'] ?? '',
                'nisn' => $rowAssoc['nisn'] ?? '',
                'email' => strtolower($rowAssoc['email'] ?? ''),
                'kelas' => $rowAssoc['kelas'] ?? '',
                'jurusan' => ($rowAssoc['jurusan'] ?? '') !== '' ? $rowAssoc['jurusan'] : 'Umum',
                'no_telp' => ($rowAssoc['no_telp'] ?? $rowAssoc['whatsapp'] ?? '') !== ''
                    ? ($rowAssoc['no_telp'] ?? $rowAssoc['whatsapp'])
                    : null,
            ];

            $validator = Validator::make($candidate, [
                'name' => ['required', 'string', 'max:100'],
                'nisn' => ['required', 'digits:10', 'unique:siswas,nisn', 'unique:siswas,nis'],
                'email' => [
                    'required',
                    'email',
                    'max:255',
                    'unique:users,email',
                ],
                'kelas' => ['required', 'string', 'max:50'],
                'jurusan' => ['nullable', 'string', 'max:100'],
                'no_telp' => ['nullable', 'string', 'max:20'],
            ], [
            ]);

            if ($validator->fails()) {
                $errors[] = [
                    'row' => $rowNumber,
                    'name' => $candidate['name'],
                    'email' => $candidate['email'],
                    'nisn' => $candidate['nisn'],
                    'messages' => $validator->errors()->all(),
                ];
                continue;
            }

            $activationCode = $this->generateActivationCode();

            DB::transaction(function () use ($candidate, $sekolahId, $activationCode, $expiresAt) {
                $user = User::create([
                    'name' => $candidate['name'],
                    'email' => $candidate['email'],
                    'password' => Hash::make(Str::random(32)),
                    'role' => 'siswa',
                    'is_active' => true,
                    'must_change_password' => true,
                    'activation_code_hash' => Hash::make($activationCode),
                    'activation_expires_at' => $expiresAt,
                    'activated_at' => null,
                ]);

                Siswa::create([
                    'user_id' => $user->id,
                    'nis' => $candidate['nisn'],
                    'nisn' => $candidate['nisn'],
                    'sekolah_id' => $sekolahId,
                    'jurusan' => $candidate['jurusan'],
                    'kelas' => $candidate['kelas'],
                    'no_telp' => $candidate['no_telp'],
                ]);
            });

            $created[] = [
                'row' => $rowNumber,
                'name' => $candidate['name'],
                'nisn' => $candidate['nisn'],
                'email' => $candidate['email'],
                'kelas' => $candidate['kelas'],
                'jurusan' => $candidate['jurusan'],
                'activation_code' => $activationCode,
                'activation_expires_at' => $expiresAt->toIso8601String(),
            ];
        }

        if (count($created) > 0) {
            AuditLogger::record(
                $request->user(),
                'siswa.csv_imported',
                'Mengimpor ' . count($created) . ' akun siswa baru via CSV dengan kode aktivasi 14 hari.',
                null,
                'Impor CSV Siswa',
                ['created_count' => count($created), 'failed_count' => count($errors)],
                $request
            );
        }

        return $this->successResponse([
            'created_count' => count($created),
            'failed_count' => count($errors),
            'created' => $created,
            'errors' => $errors,
        ], count($created) . ' akun siswa berhasil diimpor.');
    }

    public function show(User $user)
    {
        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor.perusahaan', 'admin')));
    }

    public function update(UpdateUserRequest $request, User $user)
    {
        $data = $request->validated();

        if ($user->role === 'admin' && array_key_exists('is_active', $data) && !$data['is_active']) {
            if ($user->id === $request->user()?->id) {
                return $this->errorResponse('Anda tidak dapat menonaktifkan akun Anda sendiri.', 403);
            }
            if ($user->is_active && User::where('role', 'admin')->where('is_active', true)->count() <= 1) {
                return $this->errorResponse('Minimal harus ada satu akun Admin yang aktif di sistem.', 422);
            }
        }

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
            } elseif ($user->role === 'admin') {
                $adminFields = array_intersect_key($data, array_flip(['jabatan', 'no_telp']));
                if (!empty($adminFields)) {
                    $sekolahId = $this->userSchoolId($request) ?? Sekolah::query()->value('id');
                    Admin::updateOrCreate(
                        ['user_id' => $user->id],
                        array_merge(
                            ['sekolah_id' => $user->admin?->sekolah_id ?? $sekolahId],
                            $adminFields
                        )
                    );
                }
                if (array_key_exists('is_active', $data) && !$data['is_active']) {
                    $user->tokens()->delete();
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
        if ($user->role === 'admin' && $user->id === $request->user()?->id) {
            return $this->errorResponse('Gunakan halaman Profil Saya untuk mengubah kata sandi akun Anda sendiri.', 403);
        }

        $isSiswa = $user->role === 'siswa';
        $oneTimeSecret = $isSiswa ? $this->generateActivationCode() : $this->generateTemporaryPassword();
        $expiresAt = $isSiswa ? now()->addDays(14) : null;

        DB::transaction(function () use ($user, $isSiswa, $oneTimeSecret, $expiresAt, $request) {
            $user->update([
                'password' => $isSiswa ? Hash::make(Str::random(32)) : Hash::make($oneTimeSecret),
                'must_change_password' => true,
                'activation_code_hash' => $isSiswa ? Hash::make($oneTimeSecret) : null,
                'activation_expires_at' => $expiresAt,
                'activated_at' => $isSiswa ? null : $user->activated_at,
            ]);

            $user->tokens()->delete();

            AuditLogger::record(
                $request->user(),
                'user.password_reset',
                $isSiswa
                    ? "Menerbitkan ulang kode aktivasi 14 hari untuk {$user->name} ({$user->email})."
                    : "Mereset kata sandi sementara untuk {$user->name} ({$user->role}).",
                $user,
                "{$user->name} <{$user->email}>",
                [],
                $request
            );
        });

        $payload = [
            'user' => new UserResource($user->fresh()->load('siswa', 'guru', 'mentor.perusahaan', 'admin')),
            'temporary_password' => $oneTimeSecret,
        ];

        if ($isSiswa) {
            $payload['activation_code'] = $oneTimeSecret;
            $payload['activation_expires_at'] = $expiresAt->toIso8601String();
        }

        $msg = $isSiswa
            ? 'Kode aktivasi baru (berlaku 14 hari) berhasil diterbitkan. Salin kode karena hanya ditampilkan satu kali.'
            : 'Kata sandi berhasil direset. Salin kata sandi sementara karena hanya ditampilkan satu kali.';

        return $this->successResponse($payload, $msg);
    }

    public function toggleStatus(Request $request, User $user)
    {
        if ($user->id === $request->user()?->id) {
            return $this->errorResponse('Anda tidak dapat menonaktifkan akun Anda sendiri.', 403);
        }

        if ($user->role === 'admin' && $user->is_active) {
            $activeAdminCount = User::where('role', 'admin')->where('is_active', true)->count();
            if ($activeAdminCount <= 1) {
                return $this->errorResponse('Minimal harus ada satu akun Admin yang aktif di sistem.', 422);
            }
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
            new UserResource($user->fresh()->load('siswa', 'guru', 'mentor.perusahaan', 'admin')),
            $nextStatus ? 'Akun pengguna berhasil diaktifkan.' : 'Akun pengguna berhasil dinonaktifkan.'
        );
    }

    public function uploadUserAvatar(Request $request, User $user)
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($user->avatar_path && !str_starts_with($user->avatar_path, 'http')) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars', 'public');
        $user->update(['avatar_path' => $path]);

        AuditLogger::record(
            $request->user(),
            'user.avatar_updated',
            "Memperbarui foto profil akun {$user->name} ({$user->role}).",
            $user,
            "{$user->name} <{$user->email}>",
            ['role' => $user->role],
            $request
        );

        return $this->successResponse(
            new UserResource($user->fresh()->load('siswa', 'guru', 'mentor.perusahaan', 'admin')),
            'Foto profil pengguna berhasil diperbarui.'
        );
    }

    private function generateActivationCode(): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $suffix = '';
        for ($i = 0; $i < 6; $i++) {
            $suffix .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        return 'SMK2-' . $suffix;
    }

    private function generateTemporaryPassword(): string
    {
        $letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; $digits = '23456789'; $p = ''; $d = ''; for ($i = 0; $i < 4; $i++) { $p .= $letters[random_int(0, 23)]; $d .= $digits[random_int(0, 7)]; } return 'PKL-' . $p . $d;
    }
}
