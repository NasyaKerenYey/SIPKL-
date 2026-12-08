<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function activePeriod(Request $request)
    {
        $user = $request->user();
        $sekolahId = $user?->siswa?->sekolah_id
            ?? $user?->guru?->sekolah_id
            ?? $user?->admin?->sekolah_id
            ?? null;

        $activeQuery = \App\Models\PklPeriod::where('status', 'active')->orderByDesc('start_date');
        if ($sekolahId) {
            $activeQuery->where('sekolah_id', $sekolahId);
        }
        $period = $activeQuery->first()
            ?? \App\Models\PklPeriod::where('status', 'active')->orderByDesc('start_date')->first();

        $today = \Carbon\Carbon::today('Asia/Jakarta');
        $phase = 'ongoing';
        $isOperational = true;
        $message = null;

        if (!$period) {
            $phase = 'no_active_period';
            $isOperational = false;
            $message = 'Belum ada periode PKL yang aktif saat ini. Anda tetap dapat mengakses sistem dan melengkapi data profil, namun fitur operasional PKL (absensi, jurnal harian, dan penilaian) dikunci sementara hingga periode dibuka.';
        } elseif ($period->start_date && $today->lt($period->start_date)) {
            $phase = 'pre_period';
            $isOperational = false;
            $startLabel = $period->start_date->locale('id')->translatedFormat('d F Y');
            $message = "Periode PKL {$period->name} belum dimulai (dijadwalkan mulai {$startLabel}). Web sudah dapat diakses untuk melengkapi profil, namun fitur absensi dan jurnal PKL baru dibuka saat periode dimulai.";
        } elseif ($period->end_date && $today->gt($period->end_date)) {
            $phase = 'post_period';
            $isOperational = false;
            $endLabel = $period->end_date->locale('id')->translatedFormat('d F Y');
            $message = "Periode PKL {$period->name} telah berakhir pada {$endLabel}. Sistem berada dalam mode baca (arsip) hingga periode berikutnya dibuka.";
        }

        return response()->json([
            'success' => true,
            'data' => [
                'phase' => $phase,
                'is_operational' => $isOperational,
                'message' => $message,
                'server_date' => $today->toDateString(),
                'period' => $period ? [
                    'id' => $period->id,
                    'name' => $period->name,
                    'start_date' => $period->start_date?->toDateString(),
                    'end_date' => $period->end_date?->toDateString(),
                    'status' => $period->status,
                ] : null,
            ],
        ]);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'portal' => ['nullable', 'string', 'in:public,admin'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $user = User::where('email', $email)->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau kata sandi salah.',
            ], 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun tidak aktif. Silakan hubungi Admin sekolah.',
            ], 403);
        }

        if (!Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau kata sandi salah.',
            ], 401);
        }

        $portal = $credentials['portal'] ?? null;
        if ($portal === 'admin' && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Portal ini khusus untuk Administrator sekolah.',
            ], 403);
        }
        if ($portal === 'public' && $user->role === 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akun Administrator hanya dapat masuk melalui portal khusus Administrator.',
            ], 403);
        }

        $user->tokens()->delete();

        $token = $user->createToken('sipkl-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil',
            'data' => [
                'user' => new UserResource($user->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
                'token' => $token,
            ],
        ], 200);
    }

    public function inspectActivation(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string', 'min:4', 'max:64'],
        ]);

        $email = strtolower(trim($validated['email']));
        $code = strtoupper(trim($validated['token']));

        $user = User::where('email', $email)
            ->with('siswa', 'guru', 'mentor.perusahaan', 'admin')
            ->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Undangan aktivasi untuk email tersebut tidak ditemukan.',
            ], 404);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun ini dinonaktifkan oleh Administrator sekolah.',
            ], 403);
        }

        if (!$user->isPendingActivation()) {
            return response()->json([
                'success' => false,
                'already_activated' => true,
                'message' => 'Akun ini sudah aktif. Silakan langsung masuk menggunakan email dan password Anda.',
            ], 422);
        }

        if ($user->activation_expires_at && now()->greaterThan($user->activation_expires_at)) {
            return response()->json([
                'success' => false,
                'expired' => true,
                'message' => 'Tautan aktivasi sudah kedaluwarsa (batas 14 hari). Minta Admin mengirim ulang undangan aktivasi.',
            ], 422);
        }

        if (!Hash::check($code, $user->activation_code_hash)) {
            return response()->json([
                'success' => false,
                'message' => 'Tautan atau kode aktivasi tidak valid. Periksa kembali tautan pada email Anda.',
            ], 422);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'expires_at' => $user->activation_expires_at?->toIso8601String(),
                'profile' => match ($user->role) {
                    'siswa' => [
                        'nisn' => $user->siswa?->nisn ?? '',
                        'kelas' => $user->siswa?->kelas ?? '',
                        'jurusan' => $user->siswa?->jurusan ?? '',
                        'no_telp' => $user->siswa?->no_telp ?? '',
                        'alamat' => $user->siswa?->alamat ?? '',
                    ],
                    'guru' => [
                        'nip' => $user->guru?->nip ?? '',
                        'nuptk' => $user->guru?->nuptk ?? '',
                        'bidang_keahlian' => $user->guru?->bidang_keahlian ?? '',
                        'no_telp' => $user->guru?->no_telp ?? '',
                        'alamat' => $user->guru?->alamat ?? '',
                    ],
                    'mentor' => [
                        'jabatan' => $user->mentor?->jabatan ?? 'PIC / Pembimbing Industri',
                        'no_telp' => $user->mentor?->no_telp ?? '',
                        'perusahaan' => $user->mentor?->perusahaan ? [
                            'id' => $user->mentor->perusahaan->id,
                            'nama' => $user->mentor->perusahaan->nama,
                            'bidang_usaha' => $user->mentor->perusahaan->bidang_usaha ?? '',
                            'alamat' => $user->mentor->perusahaan->alamat ?? '',
                            'no_telp' => $user->mentor->perusahaan->no_telp ?? '',
                            'website' => $user->mentor->perusahaan->website ?? '',
                        ] : null,
                    ],
                    default => [
                        'jabatan' => $user->admin?->jabatan ?? 'Admin Pokja PKL',
                        'no_telp' => $user->admin?->no_telp ?? '',
                    ],
                },
            ],
        ], 200);
    }

    public function activate(Request $request)
    {
        if ($request->has('no_telp') && is_string($request->input('no_telp'))) {
            $cleaned = preg_replace('/[\s\-\x{2010}-\x{2015}\(\)\.]+/u', '', trim($request->input('no_telp')));
            $request->merge(['no_telp' => $cleaned]);
        }

        $baseValidated = $request->validate([
            'email' => ['required', 'email'],
            'activation_code' => ['required', 'string', 'min:4', 'max:64'],
            'password' => [
                'required',
                'string',
                'min:8',
                'confirmed',
                'regex:/^(?=.*[A-Za-z])(?=.*\d).+$/',
            ],
        ], [
            'password.regex' => 'Kata sandi baru wajib minimal 8 karakter dengan kombinasi huruf dan angka.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
        ]);

        $email = strtolower(trim($baseValidated['email']));
        $code = strtoupper(trim($baseValidated['activation_code']));

        $user = User::where('email', $email)
            ->with('siswa', 'guru', 'mentor.perusahaan', 'admin')
            ->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Akun dengan email tersebut tidak ditemukan. Hubungi Admin PKL.',
            ], 422);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun dinonaktifkan oleh Admin sekolah.',
            ], 403);
        }

        if (!$user->isPendingActivation()) {
            return response()->json([
                'success' => false,
                'message' => 'Akun ini sudah aktif. Silakan langsung masuk menggunakan email dan password Anda.',
            ], 422);
        }

        if ($user->activation_expires_at && now()->greaterThan($user->activation_expires_at)) {
            return response()->json([
                'success' => false,
                'message' => 'Tautan aktivasi sudah kedaluwarsa (batas 14 hari). Minta Admin mengirim ulang undangan aktivasi.',
            ], 422);
        }

        if (!Hash::check($code, $user->activation_code_hash)) {
            return response()->json([
                'success' => false,
                'message' => 'Tautan atau kode aktivasi tidak sesuai. Periksa kembali email undangan Anda.',
                'errors' => [
                    'activation_code' => ['Kode aktivasi tidak sesuai.'],
                ],
            ], 422);
        }

        $profileRules = [
            'name' => ['sometimes', 'required', 'string', 'max:100'],
        ];

        if ($user->role === 'siswa') {
            $siswaId = $user->siswa?->id;
            $profileRules = array_merge($profileRules, [
                'nisn' => [
                    'required',
                    'digits:10',
                    Rule::unique('siswas', 'nisn')->ignore($siswaId),
                    Rule::unique('siswas', 'nis')->ignore($siswaId),
                ],
                'kelas' => ['required', 'string', 'max:50'],
                'jurusan' => ['required', 'string', 'max:100'],
                'no_telp' => ['required', 'string', 'max:20', 'regex:/^(\+62|62|0)8[1-9][0-9]{6,11}$/'],
                'alamat' => ['nullable', 'string', 'max:500'],
            ]);
        } elseif ($user->role === 'guru') {
            $guruId = $user->guru?->id;
            $profileRules = array_merge($profileRules, [
                'nip' => ['nullable', 'digits:18', Rule::unique('gurus', 'nip')->ignore($guruId)],
                'nuptk' => ['nullable', 'string', 'max:20', Rule::unique('gurus', 'nuptk')->ignore($guruId)],
                'bidang_keahlian' => ['required', 'string', 'max:100'],
                'no_telp' => ['required', 'string', 'max:20', 'regex:/^(\+62|62|0)8[1-9][0-9]{6,11}$/'],
                'alamat' => ['nullable', 'string', 'max:500'],
            ]);
        } elseif ($user->role === 'mentor') {
            $profileRules = array_merge($profileRules, [
                'jabatan' => ['required', 'string', 'max:100'],
                'no_telp' => ['required', 'string', 'max:20', 'regex:/^(\+62|62|0)8[1-9][0-9]{6,11}$/'],
                'nama_perusahaan' => ['nullable', 'string', 'max:255'],
                'bidang_usaha' => ['nullable', 'string', 'max:255'],
                'alamat_perusahaan' => ['required', 'string', 'max:1000'],
                'no_telp_perusahaan' => ['nullable', 'string', 'max:20'],
                'website' => ['nullable', 'string', 'max:255'],
            ]);
        } else {
            $profileRules = array_merge($profileRules, [
                'jabatan' => ['nullable', 'string', 'max:100'],
                'no_telp' => ['nullable', 'string', 'max:20'],
            ]);
        }

        $profileValidated = $request->validate($profileRules, [
            'nisn.required' => 'NISN wajib diisi.',
            'nisn.digits' => 'NISN wajib 10 digit angka.',
            'nisn.unique' => 'NISN ini sudah terdaftar pada siswa lain.',
            'kelas.required' => 'Kelas wajib diisi.',
            'jurusan.required' => 'Jurusan / kompetensi keahlian wajib diisi.',
            'bidang_keahlian.required' => 'Bidang keahlian / mata pelajaran wajib diisi.',
            'jabatan.required' => 'Jabatan di perusahaan wajib diisi.',
            'alamat_perusahaan.required' => 'Alamat lengkap kantor perusahaan wajib diisi.',
            'no_telp.required' => 'Nomor HP / WhatsApp aktif wajib diisi.',
            'no_telp.regex' => 'Gunakan nomor HP Indonesia yang valid (awalan 08 atau +62).',
        ]);

        DB::transaction(function () use ($user, $baseValidated, $profileValidated, $request) {
            $userUpdates = [
                'password' => Hash::make($baseValidated['password']),
                'email_verified_at' => $user->email_verified_at ?? now(),
                'activation_code_hash' => null,
                'activation_expires_at' => null,
                'activated_at' => now(),
                'password_changed_at' => now(),
                'must_change_password' => false,
            ];

            if (!empty($profileValidated['name'])) {
                $userUpdates['name'] = preg_replace('/\s+/', ' ', trim($profileValidated['name']));
            }

            $user->update($userUpdates);

            if ($user->role === 'siswa' && $user->siswa) {
                $user->siswa->update([
                    'nis' => $profileValidated['nisn'],
                    'nisn' => $profileValidated['nisn'],
                    'kelas' => trim($profileValidated['kelas']),
                    'jurusan' => trim($profileValidated['jurusan']),
                    'no_telp' => $profileValidated['no_telp'],
                    'alamat' => $profileValidated['alamat'] ?? $user->siswa->alamat,
                ]);
            } elseif ($user->role === 'guru' && $user->guru) {
                $user->guru->update([
                    'nip' => $profileValidated['nip'] ?? $user->guru->nip,
                    'nuptk' => $profileValidated['nuptk'] ?? $user->guru->nuptk,
                    'bidang_keahlian' => trim($profileValidated['bidang_keahlian']),
                    'no_telp' => $profileValidated['no_telp'],
                    'alamat' => $profileValidated['alamat'] ?? $user->guru->alamat,
                ]);
            } elseif ($user->role === 'mentor' && $user->mentor) {
                $user->mentor->update([
                    'jabatan' => trim($profileValidated['jabatan']),
                    'no_telp' => $profileValidated['no_telp'],
                ]);

                if ($user->mentor->perusahaan) {
                    $companyUpdates = [
                        'alamat' => trim($profileValidated['alamat_perusahaan']),
                    ];
                    if (!empty($profileValidated['nama_perusahaan'])) {
                        $companyUpdates['nama'] = trim($profileValidated['nama_perusahaan']);
                    }
                    if (!empty($profileValidated['bidang_usaha'])) {
                        $companyUpdates['bidang_usaha'] = trim($profileValidated['bidang_usaha']);
                    }
                    if (!empty($profileValidated['no_telp_perusahaan'])) {
                        $companyUpdates['no_telp'] = trim($profileValidated['no_telp_perusahaan']);
                    }
                    if (!empty($profileValidated['website'])) {
                        $companyUpdates['website'] = trim($profileValidated['website']);
                    }
                    $user->mentor->perusahaan->update($companyUpdates);
                }
            } elseif ($user->role === 'admin' && $user->admin) {
                $user->admin->update([
                    'jabatan' => $profileValidated['jabatan'] ?? $user->admin->jabatan,
                    'no_telp' => $profileValidated['no_telp'] ?? $user->admin->no_telp,
                ]);
            }

            AuditLogger::record(
                $user,
                'account.activated',
                "Pengguna {$user->name} ({$user->role}) berhasil mengaktivasi akun dan melengkapi profil.",
                $user,
                $user->email,
                ['role' => $user->role],
                $request
            );
        });

        $user->tokens()->delete();
        $token = $user->createToken('sipkl-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Aktivasi akun berhasil. Selamat datang di SIPKL!',
            'data' => [
                'user' => new UserResource($user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
                'token' => $token,
            ],
        ], 200);
    }

    public function changePassword(Request $request)
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed', 'different:current_password'],
        ]);

        $user = $request->user();

        if (!Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Kata sandi saat ini tidak sesuai.',
                'errors' => [
                    'current_password' => ['Kata sandi saat ini tidak sesuai.'],
                ],
            ], 422);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
            'password_changed_at' => now(),
            'must_change_password' => false,
        ]);

        if ($user->role === 'admin') {
            AuditLogger::record(
                $user,
                'admin.password_changed',
                "Admin {$user->name} memperbarui kata sandi akunnya secara mandiri.",
                $user,
                $user->email,
                [],
                $request
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Kata sandi berhasil diperbarui.',
            'data' => new UserResource($user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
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

    public function updateProfile(Request $request)
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'no_telp' => ['sometimes', 'required', 'string', 'max:25'],
            'alamat' => ['sometimes', 'nullable', 'string', 'max:500'],
            'nisn' => ['sometimes', 'nullable', 'digits:10'],
            'kelas' => ['sometimes', 'nullable', 'string', 'max:50'],
            'jurusan' => ['sometimes', 'nullable', 'string', 'max:100'],
            'nip' => ['sometimes', 'nullable', 'digits:18'],
            'nuptk' => ['sometimes', 'nullable', 'string', 'max:20'],
            'bidang_keahlian' => ['sometimes', 'nullable', 'string', 'max:100'],
            'jabatan' => ['sometimes', 'nullable', 'string', 'max:100'],
            'nama_perusahaan' => ['sometimes', 'nullable', 'string', 'max:255'],
            'bidang_usaha' => ['sometimes', 'nullable', 'string', 'max:255'],
            'alamat_perusahaan' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'no_telp_perusahaan' => ['sometimes', 'nullable', 'string', 'max:25'],
            'website' => ['sometimes', 'nullable', 'string', 'max:255'],
            'foto' => ['sometimes', 'nullable', 'string', 'max:5000000'],
        ]);

        $user = $request->user();
        if (!empty($validated['name'])) {
            $user->update(['name' => preg_replace('/\s+/', ' ', trim($validated['name']))]);
        }

        if ($user->role === 'siswa' && $user->siswa) {
            $siswaUpd = [];
            if (array_key_exists('no_telp', $validated)) $siswaUpd['no_telp'] = trim($validated['no_telp']);
            if (array_key_exists('alamat', $validated)) $siswaUpd['alamat'] = $validated['alamat'];
            if (!empty($validated['nisn'])) {
                $siswaUpd['nisn'] = $validated['nisn'];
                $siswaUpd['nis'] = $validated['nisn'];
            }
            if (array_key_exists('kelas', $validated)) $siswaUpd['kelas'] = $validated['kelas'];
            if (array_key_exists('jurusan', $validated)) $siswaUpd['jurusan'] = $validated['jurusan'];
            if (!empty($siswaUpd)) $user->siswa->update($siswaUpd);
        } elseif ($user->role === 'guru' && $user->guru) {
            $guruUpd = [];
            if (array_key_exists('no_telp', $validated)) $guruUpd['no_telp'] = trim($validated['no_telp']);
            if (array_key_exists('alamat', $validated)) $guruUpd['alamat'] = $validated['alamat'];
            if (array_key_exists('nip', $validated)) $guruUpd['nip'] = $validated['nip'];
            if (array_key_exists('nuptk', $validated)) $guruUpd['nuptk'] = $validated['nuptk'];
            if (array_key_exists('bidang_keahlian', $validated)) $guruUpd['bidang_keahlian'] = $validated['bidang_keahlian'];
            if (!empty($guruUpd)) $user->guru->update($guruUpd);
        } elseif ($user->role === 'mentor' && $user->mentor) {
            $mentorUpd = [];
            if (array_key_exists('no_telp', $validated)) $mentorUpd['no_telp'] = trim($validated['no_telp']);
            if (array_key_exists('jabatan', $validated)) $mentorUpd['jabatan'] = $validated['jabatan'];
            if (!empty($mentorUpd)) $user->mentor->update($mentorUpd);

            if ($user->mentor->perusahaan) {
                $compUpd = [];
                if (!empty($validated['nama_perusahaan'])) $compUpd['nama'] = trim($validated['nama_perusahaan']);
                if (array_key_exists('bidang_usaha', $validated)) $compUpd['bidang_usaha'] = $validated['bidang_usaha'];
                if (array_key_exists('alamat_perusahaan', $validated)) $compUpd['alamat'] = $validated['alamat_perusahaan'];
                if (array_key_exists('no_telp_perusahaan', $validated)) $compUpd['no_telp'] = $validated['no_telp_perusahaan'];
                if (array_key_exists('website', $validated)) $compUpd['website'] = $validated['website'];
                if (!empty($compUpd)) $user->mentor->perusahaan->update($compUpd);
            }
        } elseif ($user->role === 'admin' && $user->admin) {
            $adminUpd = [];
            if (array_key_exists('no_telp', $validated)) $adminUpd['no_telp'] = trim($validated['no_telp']);
            if (array_key_exists('jabatan', $validated)) $adminUpd['jabatan'] = $validated['jabatan'];
            if (!empty($adminUpd)) $user->admin->update($adminUpd);
        }

        if (array_key_exists('foto', $validated)) {
            $foto = $validated['foto'];
            if ($foto !== null && $foto !== '' && !str_starts_with($foto, 'data:image/')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Format foto tidak valid.',
                ], 422);
            }
            $cleanFoto = ($foto === '' ? null : $foto);
            if ($user->role === 'mentor' && $user->mentor) {
                $user->mentor->update(['foto' => $cleanFoto]);
            } elseif ($user->role === 'siswa' && $user->siswa) {
                $user->siswa->update(['foto' => $cleanFoto]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Profil berhasil diperbarui.',
            'data' => new UserResource($user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
        ], 200);
    }

    public function uploadAvatar(Request $request)
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $user = $request->user();
        if ($user->avatar_path && !str_starts_with($user->avatar_path, 'http')) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars', 'public');
        $user->update(['avatar_path' => $path]);
        $fresh = $user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin');

        return response()->json([
            'success' => true,
            'message' => 'Foto profil berhasil diperbarui.',
            'avatar_url' => $fresh->avatar_url,
            'data' => new UserResource($fresh),
        ], 200);
    }

    public function deleteAvatar(Request $request)
    {
        $user = $request->user();
        if ($user->avatar_path && !str_starts_with($user->avatar_path, 'http')) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $user->update(['avatar_path' => null]);
        $fresh = $user->fresh()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin');

        return response()->json([
            'success' => true,
            'message' => 'Foto profil berhasil dihapus.',
            'avatar_url' => null,
            'data' => new UserResource($fresh),
        ], 200);
    }

    public function loginHelp()
    {
        $admins = User::where('role', 'admin')
            ->where('is_active', true)
            ->with('admin')
            ->orderBy('id')
            ->get();

        $adminUser = $admins->first(function ($u) {
            $digits = preg_replace('/\D+/', '', (string) ($u->admin?->no_telp ?? ''));
            return strlen($digits) >= 9;
        }) ?? $admins->first();

        $rawPhone = trim((string) ($adminUser?->admin?->no_telp ?? ''));
        $digits = preg_replace('/\D+/', '', $rawPhone);
        if (str_starts_with($digits, '0')) {
            $digits = '62' . substr($digits, 1);
        } elseif (str_starts_with($digits, '8')) {
            $digits = '62' . $digits;
        }

        $hasWa = strlen($digits) >= 10;

        return response()->json([
            'success' => true,
            'data' => [
                'admin_name' => $adminUser?->name ?: 'Admin Pokja PKL',
                'jabatan' => $adminUser?->admin?->jabatan ?: 'Koordinator Pokja PKL',
                'phone_display' => $hasWa ? $rawPhone : null,
                'wa_number' => $hasWa ? $digits : null,
            ],
        ], 200);
    }

    public function me(Request $request)
    {
        return response()->json([
            'success' => true,
            'data' => new UserResource($request->user()->load('siswa', 'guru.sekolah', 'mentor.perusahaan', 'admin')),
        ], 200);
    }
}
