<?php

namespace AppHttpMiddleware;

use Closure;
use IlluminateHttpRequest;
use SymfonyComponentHttpFoundationResponse;

class CheckUserActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (!$user || !$user->is_active) {
            if ($user) {
                $user->tokens()->delete();
            }

            return response()->json([
                'success' => false,
                'account_inactive' => true,
                'message' => 'Akun dinonaktifkan oleh Admin Pokja PKL. Sesi Anda telah dihentikan.',
            ], 403);
        }

        return $next($request);
    }
}
