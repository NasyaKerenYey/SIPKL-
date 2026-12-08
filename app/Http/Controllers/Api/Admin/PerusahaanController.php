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
            'pic_name' => ['nullable', 'string', 'max:100'],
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
            'email.required' => 'Email perusahaan / PIC DUDI wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Email ini sudah terdaftar pada akun pengguna lain di sistem.',
        ]);

        $data['is_active'] = $data['is_active'] ?? true;
        $activationCode = $this->generateActivationCode();
        $expiresAt = now()->addDays(14);
        $picName = trim((string) ($data['pic_name'] ?? '')) ?: 'PIC ' . $data['nama'];

        [$perusahaan, $mentorUser] = DB::transaction(function () use ($data, $picName, $activationCode, $expiresAt, $request) {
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
                'password' => Hash::make(Str::random(32)),
                'role' => 'mentor',
                'is_active' => true,
                'must_change_password' => true,
                'activation_code_hash' => Hash::make($activationCode),
                'activation_expires_at' => $expiresAt,
                'activated_at' => null,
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
                "Mendaftarkan mitra perusahaan {$perusahaan->nama} dan mengirim undangan aktivasi ke {$user->email}.",
                $perusahaan,
                $perusahaan->nama,
                ['email' => $user->email],
                $request
            );

            return [$perusahaan, $user];
        });

        $activationUrl = $this->buildActivationUrl($mentorUser->email, $activationCode);
        $mailSent = $this->sendActivationEmail($mentorUser, $activationUrl, $activationCode, $expiresAt, $perusahaan->nama);

        return $this->successResponse([
            'perusahaan' => new PerusahaanResource($perusahaan),
            'user' => new UserResource($mentorUser->load('mentor.perusahaan')),
            'activation_url' => $activationUrl,
            'activation_code' => $activationCode,
            'activation_expires_at' => $expiresAt->toIso8601String(),
            'mail_sent' => $mailSent,
        ], 'Mitra perusahaan berhasil didaftarkan dan undangan aktivasi telah dikirim ke email DUDI.', 201);
    }

    public function show(Perusahaan $perusahaan)
    {
        return $this->successResponse(new PerusahaanResource($perusahaan));
    }

    public function update(Request $request, Perusahaan $perusahaan)
    {
        $data = $request->validate([
            'nama' => ['sometimes', 'required', 'string', 'max:255'],
            'bidang_usaha' => ['nullable', 'string', 'max:255'],
            'alamat' => ['nullable', 'string', 'max:1000'],
            'no_telp' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:255'],
            'website' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'radius_absensi' => ['nullable', 'integer', 'min:10', 'max:10000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        DB::transaction(function () use ($perusahaan, $data, $request) {
            $wasActive = (bool) $perusahaan->is_active;
            $perusahaan->update($data);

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

    private function generateActivationCode(): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $suffix = '';
        for ($i = 0; $i < 8; $i++) {
            $suffix .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        return 'SIPKL-' . $suffix;
    }

    private function buildActivationUrl(string $email, string $code): string
    {
        return url('/aktivasi') . '?email=' . urlencode($email) . '&token=' . urlencode($code);
    }

    private function sendActivationEmail(User $user, string $url, string $code, $expiresAt, ?string $companyName = null): bool
    {
        try {
            Mail::to($user->email)->send(new AccountActivationMail(
                $user,
                $url,
                $code,
                $expiresAt->timezone('Asia/Jakarta')->format('d M Y H:i') . ' WIB',
                $companyName
            ));
            return true;
        } catch (\Throwable $e) {
            Log::warning('Gagal mengirim email aktivasi perusahaan: ' . $e->getMessage(), ['email' => $user->email]);
            return false;
        }
    }
}
