<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Resources\PerusahaanResource;
use App\Http\Resources\UserResource;
use App\Mail\AccountActivationMail;
use App\Models\Mentor;
use App\Models\Perusahaan;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class PerusahaanController extends BaseController
{
    public function index(Request $request)
    {
        $perusahaans = Perusahaan::with(['workSchedules' => fn ($q) => $q->with(['scheduleDays', 'holidays'])->orderByDesc('effective_from')])
            ->when($request->input('search'), function ($q, $s) {
                $q->where(function ($sub) use ($s) {
                    $sub->where('nama', 'like', "%{$s}%")
                        ->orWhere('bidang_usaha', 'like', "%{$s}%")
                        ->orWhere('alamat', 'like', "%{$s}%")
                        ->orWhere('email', 'like', "%{$s}%");
                });
            })
            ->when($request->has('is_active') && $request->input('is_active') !== '', function ($q) use ($request) {
                $q->where('is_active', filter_var($request->input('is_active'), FILTER_VALIDATE_BOOLEAN));
            })
            ->orderByDesc('id')
            ->paginate(50);

        return $this->paginateResponse(
            PerusahaanResource::collection($perusahaans),
            [
                'current_page' => $perusahaans->currentPage(),
                'last_page' => $perusahaans->lastPage(),
                'per_page' => $perusahaans->perPage(),
                'total' => $perusahaans->total(),
            ]
        );
    }

    public function store(Request $request)
    {
        if ($request->has('email') && is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }

        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'pic_name' => ['required', 'string', 'max:100'],
            'bidang_usaha' => ['nullable', 'string', 'max:255'],
            'alamat' => ['nullable', 'string', 'max:1000'],
            'no_telp' => ['nullable', 'string', 'max:20'],
            'website' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'radius_absensi' => ['nullable', 'integer', 'min:10', 'max:10000'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'nama.required' => 'Nama perusahaan wajib diisi.',
            'pic_name.required' => 'Nama PIC / mentor DUDI wajib diisi.',
            'email.required' => 'Email perusahaan / PIC DUDI wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Email ini sudah terdaftar pada akun pengguna lain di sistem.',
        ]);

        $data['is_active'] = $data['is_active'] ?? true;
        $picName = trim((string) $data['pic_name']);

        [$perusahaan, $mentorUser] = DB::transaction(function () use ($data, $picName, $request) {
            $perusahaan = Perusahaan::create([
                'nama' => trim($data['nama']),
                'bidang_usaha' => $data['bidang_usaha'] ?? null,
                'alamat' => $data['alamat'] ?? null,
                'no_telp' => $data['no_telp'] ?? null,
                'email' => $data['email'],
                'website' => $data['website'] ?? null,
                'latitude' => $data['latitude'] ?? null,
                'longitude' => $data['longitude'] ?? null,
                'radius_absensi' => $data['radius_absensi'] ?? null,
                'is_active' => $data['is_active'],
            ]);

            $user = User::create([
                'name' => $picName,
                'email' => $data['email'],
                'password' => Hash::make('sipkl12345'),
                'role' => 'mentor',
                'is_active' => true,
                'must_change_password' => false,
                'activation_code_hash' => null,
                'activation_expires_at' => null,
                'activated_at' => now(),
            ]);

            Mentor::create([
                'user_id' => $user->id,
                'perusahaan_id' => $perusahaan->id,
                'jabatan' => 'PIC / Pembimbing Industri',
                'no_telp' => $data['no_telp'] ?? null,
            ]);

            AuditLogger::record(
                $request->user(),
                'perusahaan.created',
                "Mendaftarkan mitra perusahaan {$perusahaan->nama} beserta akun login DUDI ({$user->email}).",
                $perusahaan,
                $perusahaan->nama,
                ['email' => $user->email],
                $request
            );

            return [$perusahaan, $user];
        });

        $emailSent = true;
        $emailError = null;
        try {
            Mail::to($mentorUser->email)->send(
                new AccountActivationMail($mentorUser, url('/login'), $perusahaan->nama)
            );
        } catch (\Throwable $e) {
            $emailSent = false;
            $emailError = $e->getMessage();
            Log::warning('Gagal mengirim email undangan DUDI: ' . $emailError, [
                'perusahaan_id' => $perusahaan->id,
                'email' => $mentorUser->email,
            ]);
        }

        $message = $emailSent
            ? "Mitra perusahaan berhasil didaftarkan dan email akses telah dikirim ke {$mentorUser->email}."
            : "Mitra perusahaan berhasil didaftarkan, namun pengiriman email gagal ({$emailError}).";

        return $this->successResponse([
            'perusahaan' => new PerusahaanResource($perusahaan),
            'user' => new UserResource($mentorUser->load('mentor.perusahaan')),
            'email_sent' => $emailSent,
        ], $message, 201);
    }

    public function show(Perusahaan $perusahaan)
    {
        return $this->successResponse(new PerusahaanResource($perusahaan));
    }

    public function update(Request $request, Perusahaan $perusahaan)
    {
        if ($request->has('email') && is_string($request->input('email'))) {
            $trimmedEmail = strtolower(trim($request->input('email')));
            $request->merge(['email' => $trimmedEmail !== '' ? $trimmedEmail : null]);
        }

        $mentorUserIds = Mentor::where('perusahaan_id', $perusahaan->id)->pluck('user_id')->all();

        $data = $request->validate([
            'nama' => ['sometimes', 'required', 'string', 'max:255'],
            'pic_name' => ['nullable', 'string', 'max:100'],
            'bidang_usaha' => ['nullable', 'string', 'max:255'],
            'alamat' => ['nullable', 'string', 'max:1000'],
            'no_telp' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($mentorUserIds[0] ?? null)],
            'website' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'radius_absensi' => ['nullable', 'integer', 'min:10', 'max:10000'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'email.unique' => 'Email ini sudah terdaftar pada akun pengguna lain di sistem.',
        ]);

        DB::transaction(function () use ($perusahaan, $data, $mentorUserIds, $request) {
            $wasActive = (bool) $perusahaan->is_active;
            $companyData = collect($data)->except(['pic_name'])->all();
            $perusahaan->update($companyData);

            if (!empty($mentorUserIds)) {
                $mentorUserSync = [];
                if (!empty($data['email'])) {
                    $mentorUserSync['email'] = $data['email'];
                }
                if (isset($data['pic_name']) && trim((string) $data['pic_name']) !== '') {
                    $mentorUserSync['name'] = trim((string) $data['pic_name']);
                }
                if (!empty($mentorUserSync)) {
                    User::whereIn('id', $mentorUserIds)->update($mentorUserSync);
                }
            }

            $isStatusOnly = array_keys($data) === ['is_active'];
            $action = $isStatusOnly
                ? ($perusahaan->is_active ? 'perusahaan.activated' : 'perusahaan.deactivated')
                : 'perusahaan.updated';
            $summary = $isStatusOnly
                ? ($perusahaan->is_active
                    ? "Mengaktifkan kembali mitra perusahaan {$perusahaan->nama}."
                    : "Menonaktifkan mitra perusahaan {$perusahaan->nama}.")
                : "Memperbarui data mitra perusahaan {$perusahaan->nama}.";

            AuditLogger::record(
                $request->user(),
                $action,
                $summary,
                $perusahaan,
                $perusahaan->nama,
                ['was_active' => $wasActive, 'is_active' => (bool) $perusahaan->is_active],
                $request
            );
        });

        return $this->successResponse(
            new PerusahaanResource($perusahaan->fresh()),
            'Data perusahaan mitra berhasil diperbarui.'
        );
    }
}
