<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckUserActive
{
    public function handle(Request $request, Closure $next): Response
    {
        if (!$request->user() || !$request->user()->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun tidak aktif. Silahkan hubungi Admin.'
            ], 403);
        }

        return $next($request);
    }
}
