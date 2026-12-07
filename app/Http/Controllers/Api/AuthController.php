<?php

namespace App\Http\Controllers\Api;

use App\Services\AuditLogger;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use App\Models\User;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;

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

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau password salah.',
            ], 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun tidak aktif. Silakan hubungi Admin sekolah.',
            ], 403);
        }

        if ($user->isPendingActivation()) {
            return response()->json([
                'success' => false,
                'requires_activation' => true,
                'message' => 'Akun siswa belum diaktivasi. Silakan aktivasi menggunakan email terdaftar dan kode aktivasi dari Admin.',
            ], 403);
        }

        if (!Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau password salah.',
            ], 401);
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
                'message' => 'Akun Administrator hanya dapat masuk melalui portal khusus Administrator.',
            ], 403);
        }

        // Kebijakan 1 akun = 1 sesi aktif: cabut token pada perangkat/browser sebelumnya
        $user->tokens()->delete();

        $token = $user->createToken('sipkl-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil',
            'data' => [
                'user' => new UserResource($user->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
                'token' => $token,
            ],
        ], 200);
    }

    public function activate(Request $request)
    {
        $validated = $request->validate([
            'email' => [
                'required',
                'email',
            ],
            'activation_code' => ['required', 'string', 'min:6', 'max:32'],
            'password' => [
                'required',
                'string',
                'min:8',
                'confirmed',
                'regex:/^(?=.*[A-Za-z])(?=.*\d).+$/',
            ],
        ], [
            'password.regex' => 'Password baru wajib minimal 8 karakter dengan kombinasi huruf dan angka.',
        ]);

        $email = strtolower(trim($validated['email']));
        $code = strtoupper(trim($validated['activation_code']));

        $user = User::where('email', $email)
            ->where('role', 'siswa')
            ->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Akun siswa dengan email tersebut tidak ditemukan. Hubungi Admin PKL.',
            ], 422);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun dinonaktifkan oleh Admin sekolah.',
            ], 403);
        }

        if (!$user->isPendingActivation()) {
            return response()->json([
                'success' => false,
                'message' => 'Akun ini sudah aktif. Silakan langsung masuk menggunakan email dan password Anda.',
            ], 422);
        }

        $siswaId = \App\Models\Siswa::where('user_id', $user->id)->value('id');
        $hasActivePlacement = $siswaId
            ? \App\Models\Placement::where('siswa_id', $siswaId)
                ->whereIn('status', ['active', 'Aktif'])
                ->exists()
            : false;

        if (!$hasActivePlacement) {
            return response()->json([
                'success' => false,
                'message' => 'Akun belum dapat diaktivasi karena Anda belum memiliki penempatan PKL aktif. Hubungi Admin PKL.',
            ], 422);
        }

        if ($user->activation_expires_at && now()->greaterThan($user->activation_expires_at)) {
            return response()->json([
                'success' => false,
                'message' => 'Kode aktivasi sudah kedaluwarsa (batas 14 hari). Minta Admin menerbitkan kode aktivasi baru.',
            ], 422);
        }

        if (!Hash::check($code, $user->activation_code_hash)) {
            return response()->json([
                'success' => false,
                'message' => 'Kode aktivasi tidak sesuai. Periksa kembali kode dari Admin sekolah.',
                'errors' => [
                    'activation_code' => ['Kode aktivasi tidak sesuai.'],
                ],
            ], 422);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
            'activation_code_hash' => null,
            'activation_expires_at' => null,
            'activated_at' => now(),
            'password_changed_at' => now(),
            'must_change_password' => false,
        ]);

        AuditLogger::record(
            $user,
            'student.activated',
            "Siswa {$user->name} ({$user->email}) berhasil mengaktivasi akun PKL.",
            $user,
            $user->email,
            [],
            $request
        );

        // Kebijakan 1 akun = 1 sesi aktif: cabut token pada perangkat/browser sebelumnya
        $user->tokens()->delete();

        $token = $user->createToken('sipkl-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Aktivasi akun berhasil. Selamat datang di SIPKL!',
            'data' => [
                'user' => new UserResource($user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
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

        if (!Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Kata sandi saat ini tidak sesuai.',
                'errors' => [
                    'current_password' => ['Kata sandi saat ini tidak sesuai.'],
                ],
            ], 422);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
            'password_changed_at' => now(),
            'must_change_password' => false,
        ]);

        if ($user->role === 'admin') {
            AuditLogger::record(
                $user,
                'admin.password_changed',
                "Admin {$user->name} memperbarui kata sandi akunnya secara mandiri.",
                $user,
                $user->email,
                [],
                $request
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Kata sandi berhasil diperbarui.',
            'data' => new UserResource($user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
        ], 200);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logout berhasil.',
        ], 200);
    }

    public function updateProfile(Request $request)
    {
        $validated = $request->validate([
            'no_telp' => ['sometimes', 'required', 'string', 'max:25'],
            'foto' => ['sometimes', 'nullable', 'string', 'max:5000000'],
        ]);

        $user = $request->user();
        if (array_key_exists('no_telp', $validated)) {
            if ($user->role === 'guru' && $user->guru) {
                $user->guru->update(['no_telp' => trim($validated['no_telp'])]);
            } elseif ($user->role === 'mentor' && $user->mentor) {
                $user->mentor->update(['no_telp' => trim($validated['no_telp'])]);
            } elseif ($user->role === 'siswa' && $user->siswa) {
                $user->siswa->update(['no_telp' => trim($validated['no_telp'])]);
            }
        }

        if (array_key_exists('foto', $validated)) {
            $foto = $validated['foto'];
            if ($foto !== null && $foto !== '' && !str_starts_with($foto, 'data:image/')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Format foto tidak valid.',
                ], 422);
            }
            $cleanFoto = ($foto === '' ? null : $foto);
            if ($user->role === 'mentor' && $user->mentor) {
                $user->mentor->update(['foto' => $cleanFoto]);
            } elseif ($user->role === 'siswa' && $user->siswa) {
                $user->siswa->update(['foto' => $cleanFoto]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Profil berhasil diperbarui.',
            'data' => new UserResource($user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
        ], 200);
    }

    public function uploadAvatar(Request $request)
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $user = $request->user();
        if ($user->avatar_path && !str_starts_with($user->avatar_path, 'http')) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars', 'public');
        $user->update(['avatar_path' => $path]);
        $fresh = $user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin');

        return response()->json([
            'success' => true,
            'message' => 'Foto profil berhasil diperbarui.',
            'avatar_url' => $fresh->avatar_url,
            'data' => new UserResource($fresh),
        ], 200);
    }

    public function deleteAvatar(Request $request)
    {
        $user = $request->user();
        if ($user->avatar_path && !str_starts_with($user->avatar_path, 'http')) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $user->update(['avatar_path' => null]);
        $fresh = $user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin');

        return response()->json([
            'success' => true,
            'message' => 'Foto profil berhasil dihapus.',
            'avatar_url' => null,
            'data' => new UserResource($fresh),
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
        return response()->json([
            'success' => true,
            'data' => new UserResource($request->user()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
        ], 200);
    }
}
