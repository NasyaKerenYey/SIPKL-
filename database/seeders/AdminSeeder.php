<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Sekolah;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('SIPKL_ADMIN_EMAIL');
        $password = env('SIPKL_ADMIN_PASSWORD');
        $sekolahId = env('SIPKL_ADMIN_SEKOLAH_ID');

        if (! $email || ! $password || ! $sekolahId) {
            throw new RuntimeException(
                'SIPKL_ADMIN_EMAIL, SIPKL_ADMIN_PASSWORD, and SIPKL_ADMIN_SEKOLAH_ID must be configured before seeding an admin.'
            );
        }

        $sekolah = Sekolah::findOrFail((int) $sekolahId);
        $user = User::firstOrNew(['email' => $email]);

        if ($user->exists && $user->role !== 'admin') {
            throw new RuntimeException("User {$email} already exists with a non-admin role.");
        }

        $user->fill([
            'name' => env('SIPKL_ADMIN_NAME', 'SIPKL Administrator'),
            'password' => Hash::make($password),
            'role' => 'admin',
            'is_active' => true,
        ]);
        $user->save();

        Admin::updateOrCreate(
            ['user_id' => $user->id],
            ['sekolah_id' => $sekolah->id]
        );
    }
}
