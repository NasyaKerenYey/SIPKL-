<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ActivatePasswordRequest;
use App\Http\Requests\CheckActivationTokenRequest;
use App\Http\Resources\UserResource;
use App\Models\Mentor;
use App\Models\Siswa;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (
            ! $user ||
            ! Hash::check($credentials['password'], $user->password)
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau password salah',
            ], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun tidak aktif. Silahkan hubungi Admin.',
            ], 403);
        }

        $token = $user->createToken('sipkl-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil',
            'data' => [
                'user' => new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')),
                'token' => $token,
            ],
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

    public function me(Request $request)
    {
        return response()->json([
            'success' => true,
            'data' => new UserResource($request->user()->load('siswa', 'guru', 'mentor', 'admin')),
        ], 200);
    }

    public function checkActivationToken(CheckActivationTokenRequest $request): JsonResponse
    {
        $token = $request->input('token');
        $tokenHash = hash('sha256', $token);

        $user = User::query()
            ->where('activation_token', $tokenHash)
            ->first();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Token tidak valid',
            ], 422);
        }

        if ($user->activation_token_used_at) {
            return response()->json([
                'success' => false,
                'message' => 'Token sudah pernah digunakan',
            ], 422);
        }

        if ($user->activation_token_expires_at && $user->activation_token_expires_at->isPast()) {
            return response()->json([
                'success' => false,
                'message' => 'Token sudah kedaluwarsa',
            ], 422);
        }

        $context = [
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
        ];

        if ($user->role === 'siswa') {
            $metadata = $user->activation_metadata ?? [];
            $context['sekolah_id'] = $metadata['sekolah_id'] ?? null;
        }

        return response()->json([
            'success' => true,
            'data' => $context,
        ]);
    }

    public function activate(ActivatePasswordRequest $request)
    {
        $token = $request->input('token');
        $tokenHash = hash('sha256', $token);

        $user = User::query()
            ->where('activation_token', $tokenHash)
            ->lockForUpdate()
            ->first();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Token aktivasi tidak valid',
            ], 422);
        }

        if ($user->activation_token_used_at) {
            return response()->json([
                'success' => false,
                'message' => 'Token aktivasi sudah pernah digunakan',
            ], 422);
        }

        if ($user->activation_token_expires_at && $user->activation_token_expires_at->isPast()) {
            return response()->json([
                'success' => false,
                'message' => 'Token aktivasi sudah kedaluwarsa',
            ], 422);
        }

        $data = $request->validated();

        try {
            DB::transaction(function () use ($user, $data, $request): void {
                $this->validateRoleSpecificData($user, $request);

                $user->password = Hash::make($data['password']);
                $user->activation_token_used_at = now();
                $user->activation_token = null;
                $user->activation_token_expires_at = null;
                $user->is_active = true;
                $user->save();

                match ($user->role) {
                    'siswa' => $this->createSiswaProfile($user, $request),
                    'guru' => $this->updateGuruProfile($user, $request),
                    'mentor' => $this->createMentorProfile($user, $request),
                    default => null,
                };
            });
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Data profil tidak lengkap',
                'errors' => $e->errors(),
            ], 422);
        }

        AuditService::log(
            $user->id,
            'system.user.activated',
            User::class,
            $user->id,
            'Akun diaktifkan melalui token aktivasi'
        );

        return response()->json(null, 204);
    }

    private function validateRoleSpecificData(User $user, Request $request): void
    {
        $rules = match ($user->role) {
            'siswa' => [
                'nisn' => ['required', 'digits:10', 'unique:siswas,nisn'],
                'kelas' => ['required', 'string', 'max:100'],
                'jurusan' => ['nullable', 'string', 'max:255'],
                'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
                'alamat' => ['nullable', 'string'],
            ],
            'mentor' => [
                'perusahaan_id' => ['required', 'exists:perusahaans,id'],
                'nomor_surat_balasan' => ['nullable', 'string', 'max:100'],
                'jabatan' => ['nullable', 'string', 'max:255'],
                'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
            ],
            'guru' => [
                'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
                'alamat' => ['nullable', 'string'],
                'bidang_keahlian' => ['nullable', 'string', 'max:255'],
            ],
            default => [],
        };

        if (! empty($rules)) {
            Validator::make($request->all(), $rules)->validate();
        }
    }

    private function createSiswaProfile(User $user, Request $request): void
    {
        $metadata = $user->activation_metadata ?? [];
        $sekolahId = $metadata['sekolah_id'] ?? null;

        if (! $sekolahId) {
            return;
        }

        Siswa::create([
            'user_id' => $user->id,
            'nis' => $request->input('nis'),
            'nisn' => $request->input('nisn'),
            'sekolah_id' => $sekolahId,
            'kelas' => $request->input('kelas'),
            'jurusan' => $request->input('jurusan'),
            'no_telp' => $request->input('no_telp'),
            'alamat' => $request->input('alamat'),
        ]);
    }

    private function updateGuruProfile(User $user, Request $request): void
    {
        $guru = $user->guru;
        if (! $guru) {
            return;
        }

        $updateData = array_filter([
            'no_telp' => $request->input('no_telp'),
            'alamat' => $request->input('alamat'),
            'bidang_keahlian' => $request->input('bidang_keahlian'),
        ], fn ($value) => $value !== null);

        if (! empty($updateData)) {
            $guru->update($updateData);
        }
    }

    private function createMentorProfile(User $user, Request $request): void
    {
        if (! $request->has('perusahaan_id')) {
            return;
        }

        Mentor::create([
            'user_id' => $user->id,
            'perusahaan_id' => $request->input('perusahaan_id'),
            'nomor_surat_balasan' => $request->input('nomor_surat_balasan'),
            'jabatan' => $request->input('jabatan'),
            'no_telp' => $request->input('no_telp'),
        ]);
    }
}
