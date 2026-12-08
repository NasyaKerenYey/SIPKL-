<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Mail\AccountActivationMail;
use App\Models\Admin;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Perusahaan;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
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
        $activationCode = $this->generateActivationCode();
        $expiresAt = now()->addDays(14);
        $sekolahId = $this->userSchoolId($request) ?? Sekolah::query()->value('id');

        if (!$sekolahId && in_array($data['role'], ['admin', 'siswa', 'guru'], true)) {
            $sekolahId = Sekolah::firstOrCreate(
                ['nama' => 'SMK Negeri 2 Pekanbaru'],
                ['alamat' => '-']
            )->id;
        }

        $companyName = null;
        if ($data['role'] === 'mentor' && !empty($data['perusahaan_id'])) {
            $companyName = Perusahaan::where('id', $data['perusahaan_id'])->value('nama');
        }

        $user = DB::transaction(function () use ($data, $activationCode, $expiresAt, $sekolahId, $request) {
            $user = User::create([
                'name' => $data['name'],
                'email' => strtolower(trim($data['email'])),
                'password' => Hash::make(Str::random(32)),
                'role' => $data['role'],
                'is_active' => $data['is_active'] ?? true,
                'must_change_password' => true,
                'activation_code_hash' => Hash::make($activationCode),
                'activation_expires_at' => $expiresAt,
                'activated_at' => null,
            ]);

            if ($data['role'] === 'siswa') {
                Siswa::create([
                    'user_id' => $user->id,
                    'nis' => $data['nisn'] ?? null,
                    'nisn' => $data['nisn'] ?? null,
                    'sekolah_id' => $sekolahId,
                    'jurusan' => $data['jurusan'] ?? null,
                    'kelas' => $data['kelas'] ?? null,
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
                    'nomor_surat_balasan' => $data['nomor_surat_balasan'] ?? null,
                    'jabatan' => $data['jabatan'] ?? 'PIC / Pembimbing Industri',
                    'no_telp' => $data['no_telp'] ?? null,
                ]);
            }

            AuditLogger::record(
                $request->user(),
                'user.created',
                "Mengundang akun baru untuk {$user->name} ({$user->role}) ke {$user->email}.",
                $user,
                "{$user->name} <{$user->email}>",
                ['role' => $user->role],
                $request
            );

            return $user;
        });

        $activationUrl = $this->buildActivationUrl($user->email, $activationCode);
        $mailSent = $this->sendActivationEmail($user, $activationUrl, $activationCode, $expiresAt, $companyName);

        return $this->successResponse([
            'user' => new UserResource($user->load('siswa', 'guru', 'mentor.perusahaan', 'admin')),
            'activation_url' => $activationUrl,
            'activation_code' => $activationCode,
            'activation_expires_at' => $expiresAt->toIso8601String(),
            'mail_sent' => $mailSent,
        ], 'Undangan aktivasi akun berhasil dibuat dan dikirim ke email pengguna.', 201);
    }

    public function resendActivation(Request $request, User $user)
    {
        if ($user->role === 'admin' && $user->id === $request->user()?->id) {
            return $this->errorResponse('Anda tidak perlu mengirim undangan aktivasi ke akun Anda sendiri.', 403);
        }

        $activationCode = $this->generateActivationCode();
        $expiresAt = now()->addDays(14);

        DB::transaction(function () use ($user, $activationCode, $expiresAt, $request) {
            $user->update([
                'password' => Hash::make(Str::random(32)),
                'must_change_password' => true,
                'activation_code_hash' => Hash::make($activationCode),
                'activation_expires_at' => $expiresAt,
                'activated_at' => null,
            ]);

            $user->tokens()->delete();

            AuditLogger::record(
                $request->user(),
                'user.activation_resent',
                "Mengirim ulang tautan aktivasi 14 hari untuk {$user->name} ({$user->email}).",
                $user,
                "{$user->name} <{$user->email}>",
                ['role' => $user->role],
                $request
            );
        });

        $user->load('siswa', 'guru', 'mentor.perusahaan', 'admin');
        $companyName = $user->mentor?->perusahaan?->nama;
        $activationUrl = $this->buildActivationUrl($user->email, $activationCode);
        $mailSent = $this->sendActivationEmail($user, $activationUrl, $activationCode, $expiresAt, $companyName);

        return $this->successResponse([
            'user' => new UserResource($user),
            'activation_url' => $activationUrl,
            'activation_code' => $activationCode,
            'activation_expires_at' => $expiresAt->toIso8601String(),
            'mail_sent' => $mailSent,
        ], 'Tautan aktivasi baru berhasil diterbitkan dan dikirim ke email pengguna.');
    }

    public function importSiswaCsv(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt', 'max:2048'],
        ]);

        $sekolahId = $this->userSchoolId($request) ?? Sekolah::query()->value('id');
        if (!$sekolahId) {
            $sekolahId = Sekolah::firstOrCreate(
                ['nama' => 'SMK Negeri 2 Pekanbaru'],
                ['alamat' => '-']
            )->id;
        }

        $path = $request->file('file')->getRealPath();
        $rawLines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

        if (!$rawLines || count($rawLines) < 2) {
            return $this->errorResponse('File CSV kosong atau tidak memiliki baris data siswa.', 422);
        }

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
                'nisn' => ($rowAssoc['nisn'] ?? '') !== '' ? $rowAssoc['nisn'] : null,
                'email' => strtolower($rowAssoc['email'] ?? ''),
                'kelas' => ($rowAssoc['kelas'] ?? '') !== '' ? $rowAssoc['kelas'] : null,
                'jurusan' => ($rowAssoc['jurusan'] ?? '') !== '' ? $rowAssoc['jurusan'] : null,
                'no_telp' => ($rowAssoc['no_telp'] ?? $rowAssoc['whatsapp'] ?? '') !== ''
                    ? ($rowAssoc['no_telp'] ?? $rowAssoc['whatsapp'])
                    : null,
            ];

            $validator = Validator::make($candidate, [
                'name' => ['required', 'string', 'max:100'],
                'nisn' => ['nullable', 'digits:10', 'unique:siswas,nisn', 'unique:siswas,nis'],
                'email' => ['required', 'email', 'max:255', 'unique:users,email'],
                'kelas' => ['nullable', 'string', 'max:50'],
                'jurusan' => ['nullable', 'string', 'max:100'],
                'no_telp' => ['nullable', 'string', 'max:20'],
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

            $createdUser = DB::transaction(function () use ($candidate, $sekolahId, $activationCode, $expiresAt) {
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

                return $user;
            });

            $activationUrl = $this->buildActivationUrl($createdUser->email, $activationCode);
            $mailSent = $this->sendActivationEmail($createdUser, $activationUrl, $activationCode, $expiresAt);

            $created[] = [
                'row' => $rowNumber,
                'name' => $candidate['name'],
                'nisn' => $candidate['nisn'],
                'email' => $candidate['email'],
                'kelas' => $candidate['kelas'],
                'jurusan' => $candidate['jurusan'],
                'activation_url' => $activationUrl,
                'activation_code' => $activationCode,
                'activation_expires_at' => $expiresAt->toIso8601String(),
                'mail_sent' => $mailSent,
            ];
        }

        if (count($created) > 0) {
            AuditLogger::record(
                $request->user(),
                'siswa.csv_imported',
                'Mengimpor ' . count($created) . ' akun siswa baru via CSV dan mengirim email undangan aktivasi.',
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
        ], count($created) . ' undangan akun siswa berhasil dikirim.');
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
        return $this->resendActivation($request, $user);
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
        for ($i = 0; $i < 8; $i++) {
            $suffix .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        return 'SIPKL-' . $suffix;
    }

    private function buildActivationUrl(string $email, string $code): string
    {
        return url('/aktivasi') . '?email=' . urlencode($email) . '&token=' . urlencode($code);
    }

    private function sendActivationEmail(User $user, string $url, string $code, $expiresAt, ?string $companyName = null): bool
    {
        try {
            Mail::to($user->email)->send(new AccountActivationMail(
                $user,
                $url,
                $code,
                $expiresAt->timezone('Asia/Jakarta')->format('d M Y H:i') . ' WIB',
                $companyName
            ));
            return true;
        } catch (\Throwable $e) {
            Log::warning('Gagal mengirim email aktivasi pengguna: ' . $e->getMessage(), ['email' => $user->email]);
            return false;
        }
    }
}
