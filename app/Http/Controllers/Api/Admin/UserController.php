<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends BaseController
{
    public function index(Request $request)
    {
        $users = User::with('siswa', 'guru', 'mentor', 'admin')
            ->when($request->input('search'), fn($q, $s) => $q->where('name', 'like', "%{$s}%")->orWhere('email', 'like', "%{$s}%"))
            ->when($request->input('role'), fn($q, $r) => $q->where('role', $r))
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
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return $this->successResponse(new UserResource($user), 'User berhasil dibuat', 201);
    }

    public function show(User $user)
    {
        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')));
    }

    public function update(UpdateUserRequest $request, User $user)
    {
        $data = $request->validated();
        
        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        }
        
        $user->update($data);

        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')), 'User berhasil diperbarui');
    }

    public function destroy(User $user)
    {
        $user->update(['is_active' => false]);

        return $this->successResponse(null, 'User berhasil dinonaktifkan');
    }
}
