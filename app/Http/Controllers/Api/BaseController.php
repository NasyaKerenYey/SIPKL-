<?php

namespace App\Http\Controllers\Api;

use App\Traits\BelongsToSchool;
use App\Traits\HasRoleScopes;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class BaseController extends Controller
{
    use BelongsToSchool, HasRoleScopes;

    protected function successResponse($data = null, string $message = null, int $code = 200)
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
        ], $code);
    }

    protected function errorResponse(string $message, int $code = 400, $errors = null)
    {
        return response()->json([
            'success' => false,
            'message' => $message,
            'errors' => $errors,
        ], $code);
    }

    protected function paginateResponse($data, $meta)
    {
        return response()->json([
            'success' => true,
            'data' => $data,
            'meta' => $meta,
        ]);
    }

    protected function userSchoolId(?Request $request = null)
    {
        $user = auth()->user();
        if (!$user) {
            return null;
        }
        
        if ($user->role === 'admin') {
            return $user->admin?->sekolah_id ?? $request?->input('sekolah_id');
        }

        if ($user->role === 'guru') {
            return $user->guru?->sekolah_id;
        }

        if ($user->role === 'siswa') {
            return $user->siswa?->sekolah_id;
        }

        return null;
    }
}
