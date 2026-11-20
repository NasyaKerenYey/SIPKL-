<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validated([
            'email' => ['required', 'email'],
            'password' => ['required', 'string']
        ]);


        $user = User::where('email', $credentials['email'])->first();
    }
}
