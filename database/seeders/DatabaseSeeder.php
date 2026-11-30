<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        DB::table('sekolahs')->updateOrInsert(
            ['npsn' => '10403902'],
            [
                'nama' => 'SMK Negeri 2 Pekanbaru',
                'jenjang' => 'SMK',
                'alamat' => 'Jl. Pattimura No. 14, Cinta Raja, Kec. Sail, Kota Pekanbaru, Riau',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        $sekolahId = DB::table('sekolahs')->where('npsn', '10403902')->value('id');

        $adminUser = User::updateOrCreate(
            ['email' => 'admin@sipkl.sch.id'],
            [
                'name' => 'Admin Pokja PKL',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'is_active' => true,
                'must_change_password' => false,
            ]
        );

        DB::table('admins')->updateOrInsert(
            ['user_id' => $adminUser->id],
            [
                'sekolah_id' => $sekolahId,
                'jabatan' => 'Ketua Pokja PKL',
                'no_telp' => '081275001100',
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
    }
}
