<?php

namespace Database\Seeders;

use App\Models\Sekolah;
use Illuminate\Database\Seeder;

class SekolahSeeder extends Seeder
{
    public function run(): void
    {
        Sekolah::firstOrCreate(
            ['npsn' => '00000001'],
            [
                'nama' => 'Sekolah Uji SIPKL',
                'jenjang' => 'SMK',
                'alamat' => 'Alamat sekolah uji',
                'is_active' => true,
            ]
        );
    }
}