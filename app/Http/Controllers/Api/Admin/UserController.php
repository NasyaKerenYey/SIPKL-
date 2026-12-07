<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\BulkInviteTeachersRequest;
use App\Http\Requests\ResendActivationRequest;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Mail\AccountActivationInvitation;
use App\Models\Guru;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class UserController extends BaseController
{
    public function index(Request $request)
    {
        $users = User::with('siswa', 'guru', 'mentor', 'admin')
            ->when($request->input('search'), fn ($q, $s) => $q->where('name', 'like', "%{$s}%")->orWhere('email', 'like', "%{$s}%"))
            ->when($request->input('role'), fn ($q, $r) => $q->where('role', $r))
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
        $isGuru = $data['role'] === 'guru';

        $user = DB::transaction(function () use ($data, $request, $isGuru) {
            if ($isGuru) {
                $guru = Guru::query()->where('nuptk', $data['nuptk'])->lockForUpdate()->first();
                $user = $guru?->user()->lockForUpdate()->first();

                if (! $guru || ! $user || $user->role !== 'guru' || $user->is_active || $user->isActivated()) {
                    abort(422, 'Guru tidak ditemukan atau akun tidak memenuhi syarat undangan');
                }

                if (! hash_equals(mb_strtolower($user->email), mb_strtolower($data['email']))) {
                    abort(422, 'Email tujuan tidak cocok dengan akun guru');
                }
            } else {
                $activationMetadata = $data['role'] === 'siswa'
                    ? ['sekolah_id' => (int) $data['sekolah_id']]
                    : [];

                $user = User::create([
                    'name' => $data['name'],
                    'email' => $data['email'],
                    'password' => Hash::make(Str::random(64)),
                    'role' => $data['role'],
                    'is_active' => false,
                    'activation_metadata' => $activationMetadata,
                ]);
            }

            $this->sendInvitation($user, $request);

            return $user;
        });

        AuditService::log(
            $request->user()->id,
            $isGuru ? 'admin.user.activation_invited' : 'admin.user.created',
            User::class,
            $user->id,
            $request->input('reason'),
            null,
            ['role' => $user->role, 'is_active' => $user->is_active],
            $request
        );

        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor')),
            $isGuru ? 'Undangan aktivasi guru berhasil dikirim' : 'Undangan aktivasi berhasil dikirim', 201);
    }

    public function resendActivation(ResendActivationRequest $request, User $user)
    {
        if ($user->is_active || $user->isActivated() || ! in_array($user->role, ['siswa', 'guru', 'mentor'], true)) {
            return $this->errorResponse('Akun tidak memenuhi syarat untuk undangan ulang', 422);
        }

        try {
            DB::transaction(function () use ($user, $request) {
                $user = User::query()->lockForUpdate()->findOrFail($user->id);
                if ($user->is_active || $user->isActivated()) {
                    abort(422, 'Akun tidak memenuhi syarat untuk undangan ulang');
                }
                $this->sendInvitation($user, $request);
            });
        } catch (\Throwable $exception) {
            if ($exception->getCode() === 422) {
                return $this->errorResponse('Akun tidak memenuhi syarat untuk undangan ulang', 422);
            }

            return $this->errorResponse('Undangan aktivasi gagal dikirim', 503);
        }

        AuditService::log(
            $request->user()->id,
            'admin.user.activation_resent',
            User::class,
            $user->id,
            $request->input('reason'),
            null,
            ['role' => $user->role, 'is_active' => $user->is_active],
            $request
        );

        return $this->successResponse(new UserResource($user->fresh()), 'Undangan aktivasi berhasil dikirim ulang');
    }

    public function bulkInviteTeachers(BulkInviteTeachersRequest $request)
    {
        $rows = array_map('str_getcsv', file($request->file('file')->getRealPath()));
        $results = [];
        $seen = [];

        foreach ($rows as $index => $row) {
            if ($index === 0 && isset($row[0], $row[1]) && strtolower(trim($row[0])) === 'nuptk' && strtolower(trim($row[1])) === 'email') {
                continue;
            }
            if (count($row) < 2 || trim((string) $row[0]) === '' || trim((string) $row[1]) === '') {
                $results[] = ['row' => $index + 1, 'status' => 'failed', 'message' => 'Kolom NUPTK dan email wajib diisi'];

                continue;
            }

            [$nuptk, $email] = array_map('trim', array_slice($row, 0, 2));
            $key = mb_strtolower($nuptk.'|'.$email);
            if (isset($seen[$key])) {
                $results[] = ['row' => $index + 1, 'status' => 'failed', 'message' => 'Baris duplikat'];

                continue;
            }
            $seen[$key] = true;

            try {
                $result = $this->inviteTeacher($nuptk, $email, $request);
                $results[] = ['row' => $index + 1, 'status' => 'sent', 'user_id' => $result->id];
            } catch (\Throwable $exception) {
                $results[] = ['row' => $index + 1, 'status' => 'failed', 'message' => 'Undangan gagal diproses'];
            }
        }

        return $this->successResponse(['results' => $results], 'Pemrosesan undangan massal selesai');
    }

    private function inviteTeacher(string $nuptk, string $email, Request $request): User
    {
        return DB::transaction(function () use ($nuptk, $email, $request) {
            $guru = Guru::query()->where('nuptk', $nuptk)->lockForUpdate()->first();
            $user = $guru?->user()->lockForUpdate()->first();
            if (! $guru || ! $user || $user->role !== 'guru' || $user->is_active || $user->isActivated()) {
                throw new \RuntimeException('Guru tidak memenuhi syarat undangan');
            }
            if (! filter_var($email, FILTER_VALIDATE_EMAIL) || ! hash_equals(mb_strtolower($user->email), mb_strtolower($email))) {
                throw new \RuntimeException('Email tidak cocok');
            }
            $this->sendInvitation($user, $request);
            AuditService::log($request->user()->id, 'admin.user.activation_invited', User::class, $user->id, null, null, ['role' => 'guru', 'is_active' => false], $request);

            return $user;
        });
    }

    private function sendInvitation(User $user, Request $request): void
    {
        $token = Str::random(64);
        $hours = (int) config('sipkl.security.activation_token_hours', 24);
        $user->forceFill([
            'activation_token' => hash('sha256', $token),
            'activation_token_expires_at' => now()->addHours($hours),
            'activation_token_used_at' => null,
            'is_active' => false,
        ])->save();

        $frontendUrl = rtrim((string) config('sipkl.frontend.url'), '/');
        $path = '/'.ltrim((string) config('sipkl.frontend.activation_path'), '/');
        $activationUrl = $frontendUrl.$path.'?token='.urlencode($token);

        Mail::to($user->email)->send(new AccountActivationInvitation($user->name, $activationUrl, $hours));
    }

    public function show(User $user)
    {
        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')));
    }

    public function update(UpdateUserRequest $request, User $user)
    {
        $before = $user->toArray();

        $data = $request->validated();

        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
            $user->tokens()->delete();
        }

        $user->update($data);

        $after = $user->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'admin.user.updated',
            User::class,
            $user->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($after),
            $request
        );

        return $this->successResponse(new UserResource($user->load('siswa', 'guru', 'mentor', 'admin')), 'User berhasil diperbarui');
    }

    public function destroy(User $user)
    {
        $before = $user->toArray();

        DB::transaction(function () use ($user) {
            $user->update(['is_active' => false]);
            $user->tokens()->delete();
        });

        $after = $user->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'admin.user.deleted',
            User::class,
            $user->id,
            $request->input('reason', null),
            $this->sanitizeForAudit($before),
            $this->sanitizeForAudit($after),
            $request
        );

        return $this->successResponse(null, 'User berhasil dinonaktifkan dan token dibatalkan');
    }
}
