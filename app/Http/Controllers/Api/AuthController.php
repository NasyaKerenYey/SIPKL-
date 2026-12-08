<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CheckActivationTokenRequest;
use App\Http\Resources\UserResource;
use App\Models\Perusahaan;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'portal' => ['nullable', 'string', 'in:public,admin'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $user = User::where('email', $email)->first();

        if (! $user) {
            return response()->json(['success' => false, 'message' => 'Email atau password salah.'], 401);
        }

        if (! $user->is_active) {
            return response()->json(['success' => false, 'message' => 'Akun tidak aktif. Silakan hubungi Admin sekolah.'], 403);
        }

        if ($user->isPendingActivation()) {
            return response()->json([
                'success' => false,
                'requires_activation' => true,
                'role' => $user->role,
                'message' => $user->role === 'perusahaan'
                    ? 'Akun perusahaan belum diaktivasi. Silakan buka tautan aktivasi pada email perusahaan Anda.'
                    : 'Akun belum diaktivasi. Silakan lakukan aktivasi akun terlebih dahulu.',
            ], 403);
        }

        if (! Hash::check($credentials['password'], $user->password)) {
            return response()->json(['success' => false, 'message' => 'Email atau password salah.'], 401);
        }

        $portal = $credentials['portal'] ?? null;
        if ($portal === 'admin' && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Portal ini khusus untuk Administrator sekolah.',
            ], 403);
        }
        if ($portal === 'public' && $user->role === 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akun Administrator hanya dapat masuk melalui portal khusus Administrator (/admin/login).',
            ], 403);
        }

        $token = $user->createToken('sipkl-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil',
            'data' => [
                'user' => new UserResource($user->load('siswa', 'guru.sekolah', 'perusahaan', 'admin')),
                'token' => $token,
            ],
        ], 200);
    }

    public function checkActivationToken(CheckActivationTokenRequest $request)
    {
        $tokenHash = hash('sha256', $request->validated('token'));
        $user = User::query()->where('activation_token', $tokenHash)->first();

        if (! $user) {
            return response()->json(['success' => false, 'message' => 'Token aktivasi tidak valid.'], 422);
        }
        if ($user->activation_token_used_at) {
            return response()->json(['success' => false, 'message' => 'Token aktivasi sudah pernah digunakan.'], 422);
        }
        if ($user->activation_token_expires_at && $user->activation_token_expires_at->isPast()) {
            return response()->json(['success' => false, 'message' => 'Token aktivasi sudah kedaluwarsa. Minta Admin mengirim ulang undangan.'], 422);
        }

        $context = [
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
        ];

        if ($user->role === 'siswa') {
            $context['sekolah_id'] = ($user->activation_metadata ?? [])['sekolah_id'] ?? null;
        } elseif ($user->role === 'perusahaan') {
            $perusahaanId = ($user->activation_metadata ?? [])['perusahaan_id'] ?? $user->perusahaan?->id;
            $perusahaan = $perusahaanId ? Perusahaan::find($perusahaanId) : $user->perusahaan;
            if ($perusahaan) {
                $context['perusahaan'] = [
                    'id' => $perusahaan->id,
                    'nama' => $perusahaan->nama,
                    'pic_nama' => $perusahaan->pic_nama ?? $user->name,
                    'pic_jabatan' => $perusahaan->pic_jabatan ?? '',
                    'bidang_usaha' => $perusahaan->bidang_usaha ?? '',
                    'alamat' => $perusahaan->alamat ?? '',
                    'no_telp' => $perusahaan->no_telp ?? '',
                    'email' => $perusahaan->email ?? $user->email,
                    'website' => $perusahaan->website ?? '',
                    'nomor_surat_balasan' => $perusahaan->nomor_surat_balasan ?? '',
                    'latitude' => $perusahaan->latitude,
                    'longitude' => $perusahaan->longitude,
                    'radius_absensi' => $perusahaan->radius_absensi ?? 100,
                ];
            }
        }

        return response()->json(['success' => true, 'data' => $context]);
    }

    public function activateByToken(Request $request)
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $tokenHash = hash('sha256', $data['token']);
        $user = User::query()->where('activation_token', $tokenHash)->first();

        if (! $user) {
            return response()->json(['success' => false, 'message' => 'Token aktivasi tidak valid.'], 422);
        }
        if ($user->activation_token_used_at) {
            return response()->json(['success' => false, 'message' => 'Token aktivasi sudah pernah digunakan.'], 422);
        }
        if ($user->activation_token_expires_at && $user->activation_token_expires_at->isPast()) {
            return response()->json(['success' => false, 'message' => 'Token aktivasi sudah kedaluwarsa.'], 422);
        }

        try {
            DB::transaction(function () use ($user, $data, $request): void {
                $this->validateRoleSpecificData($user, $request);

                $user->password = Hash::make($data['password']);
                $user->activation_token_used_at = now();
                $user->activation_token = null;
                $user->activation_token_expires_at = null;
                $user->activated_at = now();
                $user->password_changed_at = now();
                $user->must_change_password = false;
                $user->is_active = true;
                $user->save();

                match ($user->role) {
                    'siswa' => $this->createOrUpdateSiswaProfile($user, $request),
                    'guru' => $this->updateGuruProfile($user, $request),
                    'perusahaan' => $this->completePerusahaanProfile($user, $request),
                    default => null,
                };
            });
        } catch (ValidationException $e) {
            return response()->json(['success' => false, 'message' => 'Data profil belum lengkap atau tidak valid.', 'errors' => $e->errors()], 422);
        }

        AuditService::log($user->id, 'system.user.activated', User::class, $user->id, 'Akun diaktifkan melalui token aktivasi email', null, null, $request);
        AuditLogger::record($user, "{$user->role}.activated", "Akun {$user->name} ({$user->email}) berhasil diaktivasi.", $user, $user->email, [], $request);

        $freshUser = $user->fresh()->load('siswa', 'guru.sekolah', 'perusahaan', 'admin');
        $sanctumToken = $freshUser->createToken('sipkl-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => $user->role === 'perusahaan'
                ? 'Aktivasi akun dan kelengkapan data perusahaan berhasil. Selamat datang di SIPKL!'
                : 'Aktivasi akun berhasil. Selamat datang di SIPKL!',
            'data' => [
                'user' => new UserResource($freshUser),
                'token' => $sanctumToken,
            ],
        ], 200);
    }

    public function activate(Request $request)
    {
        if ($request->filled('token')) {
            return $this->activateByToken($request);
        }

        $validated = $request->validate([
            'email' => ['required', 'email'],
            'activation_code' => ['required', 'string', 'min:6', 'max:32'],
            'password' => ['required', 'string', 'min:8', 'confirmed', 'regex:/^(?=.*[A-Za-z])(?=.*\d).+$/'],
        ], ['password.regex' => 'Password baru wajib minimal 8 karakter dengan kombinasi huruf dan angka.']);

        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        if (! $user || ! $user->activation_code_hash) {
            return response()->json(['success' => false, 'message' => 'Email atau kode aktivasi tidak valid.'], 422);
        }
        if ($user->activated_at !== null) {
            return response()->json(['success' => false, 'message' => 'Akun sudah aktif. Silakan langsung masuk menggunakan password Anda.'], 422);
        }
        if ($user->activation_expires_at && $user->activation_expires_at->isPast()) {
            return response()->json(['success' => false, 'message' => 'Kode aktivasi sudah kedaluwarsa. Hubungi Admin sekolah untuk menerbitkan kode baru.'], 422);
        }

        $normalizedCode = strtoupper(trim($validated['activation_code']));
        if (! Hash::check($normalizedCode, $user->activation_code_hash)) {
            return response()->json(['success' => false, 'message' => 'Kode aktivasi tidak sesuai. Periksa kembali kode dari Admin.'], 422);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
            'activation_code_hash' => null,
            'activation_expires_at' => null,
            'activated_at' => now(),
            'password_changed_at' => now(),
            'must_change_password' => false,
            'is_active' => true,
        ]);

        AuditLogger::record($user, "{$user->role}.activated", "Akun {$user->name} ({$user->email}) berhasil diaktivasi.", $user, $user->email, [], $request);
        $portal = $credentials['portal'] ?? null;
        if ($portal === 'admin' && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Portal ini khusus untuk Administrator sekolah.',
            ], 403);
        }
        if ($portal === 'public' && $user->role === 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akun Administrator hanya dapat masuk melalui portal khusus Administrator (/admin/login).',
            ], 403);
        }

        $token = $user->createToken('sipkl-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Aktivasi akun berhasil. Selamat datang di SIPKL!',
            'data' => [
                'user' => new UserResource($user->fresh()->load('siswa', 'guru.sekolah', 'perusahaan', 'admin')),
                'token' => $token,
            ],
        ], 200);
    }

    public function changePassword(Request $request)
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed', 'different:current_password'],
        ]);

        $user = $request->user();
        if (! Hash::check($validated['current_password'], $user->password)) {
            return response()->json(['success' => false, 'message' => 'Kata sandi saat ini tidak sesuai.', 'errors' => ['current_password' => ['Kata sandi saat ini tidak sesuai.']]], 422);
        }

        $user->update(['password' => Hash::make($validated['password']), 'password_changed_at' => now(), 'must_change_password' => false]);

        if ($user->role === 'admin') {
            AuditLogger::record($user, 'admin.password_changed', "Admin {$user->name} memperbarui kata sandi akunnya secara mandiri.", $user, $user->email, [], $request);
        }

        return response()->json([
            'success' => true,
            'message' => 'Kata sandi berhasil diperbarui.',
            'data' => new UserResource($user->fresh()->load('siswa', 'guru.sekolah', 'perusahaan', 'admin')),
        ], 200);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['success' => true, 'message' => 'Logout berhasil.'], 200);
    }

    public function updateProfile(Request $request)
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'no_telp' => ['sometimes', 'nullable', 'string', 'max:25'],
            'foto' => ['sometimes', 'nullable', 'string', 'max:5000000'],
            'nama' => ['sometimes', 'required', 'string', 'max:255'],
            'pic_nama' => ['sometimes', 'nullable', 'string', 'max:255'],
            'pic_jabatan' => ['sometimes', 'nullable', 'string', 'max:255'],
            'bidang_usaha' => ['sometimes', 'nullable', 'string', 'max:255'],
            'alamat' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'website' => ['sometimes', 'nullable', 'string', 'max:255'],
            'nomor_surat_balasan' => ['sometimes', 'nullable', 'string', 'max:100'],
            'latitude' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
            'radius_absensi' => ['sometimes', 'nullable', 'integer', 'min:10', 'max:10000'],
        ]);

        $user = $request->user();

        if (array_key_exists('name', $validated)) {
            $user->update(['name' => trim($validated['name'])]);
        }

        if ($user->role === 'perusahaan' && $user->perusahaan) {
            $companyUpdates = [];
            foreach (['nama', 'pic_nama', 'pic_jabatan', 'bidang_usaha', 'alamat', 'no_telp', 'website', 'nomor_surat_balasan', 'latitude', 'longitude', 'radius_absensi'] as $field) {
                if (array_key_exists($field, $validated)) {
                    $companyUpdates[$field] = is_string($validated[$field]) ? trim($validated[$field]) : $validated[$field];
                }
            }
            if (! empty($companyUpdates)) {
                $user->perusahaan->update($companyUpdates);
                if (! empty($companyUpdates['pic_nama'])) {
                    $user->update(['name' => $companyUpdates['pic_nama']]);
                }
            }
        } elseif (array_key_exists('no_telp', $validated)) {
            if ($user->role === 'guru' && $user->guru) {
                $user->guru->update(['no_telp' => trim((string) $validated['no_telp'])]);
            } elseif ($user->role === 'siswa' && $user->siswa) {
                $user->siswa->update(['no_telp' => trim((string) $validated['no_telp'])]);
            }
        }

        if (array_key_exists('foto', $validated) && $user->role === 'siswa' && $user->siswa) {
            $foto = $validated['foto'];
            if ($foto !== null && $foto !== '' && ! str_starts_with($foto, 'data:image/')) {
                return response()->json(['success' => false, 'message' => 'Format foto tidak valid.'], 422);
            }
            $user->siswa->update(['foto' => ($foto === '' ? null : $foto)]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Profil berhasil diperbarui.',
            'data' => new UserResource($user->fresh()->load('siswa', 'guru.sekolah', 'perusahaan', 'admin')),
        ], 200);
    }

    public function uploadAvatar(Request $request)
    {
        $request->validate(['avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120']]);
        $user = $request->user();
        if ($user->avatar_path && ! str_starts_with($user->avatar_path, 'http')) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars', 'public');
        $user->update(['avatar_path' => $path]);
        $fresh = $user->fresh()->load('siswa', 'guru.sekolah', 'perusahaan', 'admin');

        return response()->json(['success' => true, 'message' => 'Foto profil berhasil diperbarui.', 'avatar_url' => $fresh->avatar_url, 'data' => new UserResource($fresh)], 200);
    }

    public function deleteAvatar(Request $request)
    {
        $user = $request->user();
        if ($user->avatar_path && ! str_starts_with($user->avatar_path, 'http')) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $user->update(['avatar_path' => null]);
        $fresh = $user->fresh()->load('siswa', 'guru.sekolah', 'perusahaan', 'admin');

        return response()->json(['success' => true, 'message' => 'Foto profil berhasil dihapus.', 'avatar_url' => null, 'data' => new UserResource($fresh)], 200);
    }

    public function inspectActivation(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string', 'min:4', 'max:64'],
        ]);

        $email = strtolower(trim($validated['email']));
        $code = strtoupper(trim($validated['token']));

        $user = User::where('email', $email)
            ->with('siswa', 'guru', 'perusahaan', 'admin')
            ->first();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Undangan aktivasi untuk email tersebut tidak ditemukan.',
            ], 404);
        }

        if (! $user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun ini dinonaktifkan oleh Administrator sekolah.',
            ], 403);
        }

        if (! $user->isPendingActivation()) {
            return response()->json([
                'success' => false,
                'already_activated' => true,
                'message' => 'Akun ini sudah aktif. Silakan langsung masuk menggunakan email dan password Anda.',
            ], 422);
        }

        if ($user->activation_expires_at && now()->greaterThan($user->activation_expires_at)) {
            return response()->json([
                'success' => false,
                'expired' => true,
                'message' => 'Tautan aktivasi sudah kedaluwarsa. Minta Admin mengirim ulang undangan aktivasi.',
            ], 422);
        }

        if (! $user->activation_code_hash || ! Hash::check($code, $user->activation_code_hash)) {
            return response()->json([
                'success' => false,
                'message' => 'Kode aktivasi tidak valid. Periksa kembali undangan Anda.',
            ], 422);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'expires_at' => $user->activation_expires_at?->toIso8601String(),
                'profile' => match ($user->role) {
                    'siswa' => [
                        'nisn' => $user->siswa?->nisn ?? '',
                        'kelas' => $user->siswa?->kelas ?? '',
                        'jurusan' => $user->siswa?->jurusan ?? '',
                        'no_telp' => $user->siswa?->no_telp ?? '',
                        'alamat' => $user->siswa?->alamat ?? '',
                    ],
                    'guru' => [
                        'nip' => $user->guru?->nip ?? '',
                        'nuptk' => $user->guru?->nuptk ?? '',
                        'bidang_keahlian' => $user->guru?->bidang_keahlian ?? '',
                        'no_telp' => $user->guru?->no_telp ?? '',
                        'alamat' => $user->guru?->alamat ?? '',
                    ],
                    'perusahaan', 'mentor' => [
                        'jabatan' => $user->perusahaan?->pic_jabatan ?? 'PIC / Pembimbing Industri',
                        'no_telp' => $user->perusahaan?->no_telp ?? '',
                        'perusahaan' => $user->perusahaan ? [
                            'id' => $user->perusahaan->id,
                            'nama' => $user->perusahaan->nama,
                            'pic_nama' => $user->perusahaan->pic_nama ?? $user->name,
                            'pic_jabatan' => $user->perusahaan->pic_jabatan ?? '',
                            'bidang_usaha' => $user->perusahaan->bidang_usaha ?? '',
                            'alamat' => $user->perusahaan->alamat ?? '',
                            'no_telp' => $user->perusahaan->no_telp ?? '',
                            'website' => $user->perusahaan->website ?? '',
                        ] : null,
                    ],
                    default => [
                        'jabatan' => $user->admin?->jabatan ?? 'Admin Pokja PKL',
                        'no_telp' => $user->admin?->no_telp ?? '',
                    ],
                },
            ],
        ], 200);
    }

    public function loginHelp()
    {
        $admins = User::where('role', 'admin')
            ->where('is_active', true)
            ->with('admin')
            ->orderBy('id')
            ->get();

        $adminUser = $admins->first(function ($u) {
            $digits = preg_replace('/\D+/', '', (string) ($u->admin?->no_telp ?? ''));
            return strlen($digits) >= 9;
        }) ?? $admins->first();

        $rawPhone = trim((string) ($adminUser?->admin?->no_telp ?? ''));
        $digits = preg_replace('/\D+/', '', $rawPhone);
        if (str_starts_with($digits, '0')) {
            $digits = '62' . substr($digits, 1);
        } elseif (str_starts_with($digits, '8')) {
            $digits = '62' . $digits;
        }

        $hasWa = strlen($digits) >= 10;

        return response()->json([
            'success' => true,
            'data' => [
                'admin_name' => $adminUser?->name ?: 'Admin Pokja PKL',
                'jabatan' => $adminUser?->admin?->jabatan ?: 'Koordinator Pokja PKL',
                'phone_display' => $hasWa ? $rawPhone : null,
                'wa_number' => $hasWa ? $digits : null,
            ],
        ], 200);
    }

    public function me(Request $request)
    {
        return response()->json(['success' => true, 'data' => new UserResource($request->user()->load('siswa', 'guru.sekolah', 'perusahaan', 'admin'))], 200);
    }

    private function validateRoleSpecificData(User $user, Request $request): void
    {
        if ($user->role === 'siswa' && $user->siswa) {
            return;
        }

        $rules = match ($user->role) {
            'siswa' => [
                'nisn' => ['required', 'digits:10', 'unique:siswas,nisn'],
                'kelas' => ['required', 'string', 'max:100'],
                'jurusan' => ['nullable', 'string', 'max:255'],
                'no_telp' => ['nullable', 'regex:/^(?:\+62|62|0)8[0-9]{7,12}$/'],
                'alamat' => ['nullable', 'string'],
            ],
            'perusahaan' => [
                'nama' => ['sometimes', 'required', 'string', 'max:255'],
                'pic_nama' => ['required', 'string', 'max:255'],
                'pic_jabatan' => ['nullable', 'string', 'max:255'],
                'bidang_usaha' => ['nullable', 'string', 'max:255'],
                'alamat' => ['required', 'string', 'max:1000'],
                'no_telp' => ['required', 'string', 'max:25'],
                'website' => ['nullable', 'string', 'max:255'],
                'nomor_surat_balasan' => ['nullable', 'string', 'max:100'],
                'latitude' => ['nullable', 'numeric', 'between:-90,90'],
                'longitude' => ['nullable', 'numeric', 'between:-180,180'],
                'radius_absensi' => ['nullable', 'integer', 'min:10', 'max:10000'],
            ],
            'guru' => [
                'no_telp' => ['nullable', 'regex:/^(?:\+62|62|0)8[0-9]{7,12}$/'],
                'alamat' => ['nullable', 'string'],
                'bidang_keahlian' => ['nullable', 'string', 'max:255'],
            ],
            default => [],
        };

        if (! empty($rules)) {
            Validator::make($request->all(), $rules)->validate();
        }
    }

    private function createOrUpdateSiswaProfile(User $user, Request $request): void
    {
        if ($user->siswa) {
            return;
        }
        $sekolahId = ($user->activation_metadata ?? [])['sekolah_id'] ?? Sekolah::query()->value('id');
        if (! $sekolahId) {
            return;
        }
        Siswa::create([
            'user_id' => $user->id,
            'nis' => $request->input('nis') ?? $request->input('nisn'),
            'nisn' => $request->input('nisn'),
            'sekolah_id' => $sekolahId,
            'kelas' => $request->input('kelas'),
            'jurusan' => $request->input('jurusan') ?? 'Umum',
            'no_telp' => $request->input('no_telp'),
            'alamat' => $request->input('alamat'),
        ]);
    }

    private function updateGuruProfile(User $user, Request $request): void
    {
        if (! $user->guru) {
            return;
        }
        $updateData = array_filter([
            'no_telp' => $request->input('no_telp'),
            'alamat' => $request->input('alamat'),
            'bidang_keahlian' => $request->input('bidang_keahlian'),
        ], fn ($v) => $v !== null);

        if (! empty($updateData)) {
            $user->guru->update($updateData);
        }
    }

    private function completePerusahaanProfile(User $user, Request $request): void
    {
        $perusahaanId = ($user->activation_metadata ?? [])['perusahaan_id'] ?? $user->perusahaan?->id;
        $perusahaan = $perusahaanId ? Perusahaan::find($perusahaanId) : $user->perusahaan;

        $picNama = trim((string) $request->input('pic_nama', $user->name));
        $user->update(['name' => $picNama]);

        $payload = [
            'user_id' => $user->id,
            'nama' => trim((string) $request->input('nama', $perusahaan?->nama ?? $user->name)),
            'pic_nama' => $picNama,
            'pic_jabatan' => $request->filled('pic_jabatan') ? trim((string) $request->input('pic_jabatan')) : ($perusahaan?->pic_jabatan),
            'bidang_usaha' => $request->filled('bidang_usaha') ? trim((string) $request->input('bidang_usaha')) : ($perusahaan?->bidang_usaha),
            'alamat' => trim((string) $request->input('alamat', $perusahaan?->alamat ?? '')),
            'no_telp' => trim((string) $request->input('no_telp', $perusahaan?->no_telp ?? '')),
            'email' => $perusahaan?->email ?? $user->email,
            'website' => $request->filled('website') ? trim((string) $request->input('website')) : ($perusahaan?->website),
            'nomor_surat_balasan' => $request->filled('nomor_surat_balasan') ? trim((string) $request->input('nomor_surat_balasan')) : ($perusahaan?->nomor_surat_balasan),
            'latitude' => $request->filled('latitude') ? $request->input('latitude') : ($perusahaan?->latitude),
            'longitude' => $request->filled('longitude') ? $request->input('longitude') : ($perusahaan?->longitude),
            'radius_absensi' => $request->filled('radius_absensi') ? (int) $request->input('radius_absensi') : ($perusahaan?->radius_absensi ?? 100),
            'is_active' => true,
        ];

        if ($perusahaan) {
            $perusahaan->update($payload);
        } else {
            Perusahaan::create($payload);
        }
    }
}