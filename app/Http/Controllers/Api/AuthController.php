<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ActivatePasswordRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string']
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (
            !$user ||
            !Hash::check($credentials['password'], $user->password)
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau password salah'
            ], 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun tidak aktif. Silahkan hubungi Admin.'
            ], 403);
        }

        $token = $user->createToken('sipkl-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil',
            'data' => [
                'user' => new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')),
                'token' => $token
            ]
        ], 200);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logout berhasil.'
        ], 200);
    }

    public function me(Request $request)
    {
        return response()->json([
            'success' => true,
            'data' => new UserResource($request->user()->load('siswa', 'guru', 'mentor', 'admin'))
        ], 200);
    }

    public function activate(ActivatePasswordRequest $request)
    {
        $token = $request->input('token');

        $user = User::where('activation_token', $token)->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Token aktivasi tidak valid'
            ], 422);
        }

        if ($user->activation_token_used_at) {
            return response()->json([
                'success' => false,
                'message' => 'Token aktivasi sudah pernah digunakan'
            ], 422);
        }

        if ($user->activation_token_expires_at && $user->activation_token_expires_at->isPast()) {
            return response()->json([
                'success' => false,
                'message' => 'Token aktivasi sudah kedaluwarsa'
            ], 422);
        }

        $user->password = Hash::make($request->input('password'));
        $user->activation_token_used_at = now();
        $user->is_active = $user->is_active ?? true;
        $user->activation_token = null;
        $user->activation_token_expires_at = null;

        $user->save();

        AuditService::log(
            $user->id,
            'system.user.password_activated',
            User::class,
            $user->id,
            'Password diaktifkan melalui one-time token'
        );

        return response()->json(null, 204);
    }
}
