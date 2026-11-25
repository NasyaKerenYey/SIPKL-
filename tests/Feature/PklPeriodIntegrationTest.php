<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\PklPeriod;
use App\Models\Sekolah;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PklPeriodIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private Sekolah $sekolah;

    protected function setUp(): void
    {
        parent::setUp();

        $this->sekolah = Sekolah::create([
            'npsn' => '87654321',
            'nama' => 'SMK Negeri 2 Test',
            'jenjang' => 'SMK',
            'alamat' => 'Jl. Merdeka No. 5',
            'is_active' => true,
        ]);

        $this->adminUser = User::create([
            'name' => 'Admin Period Test',
            'email' => 'admin_period@test.com',
            'password' => bcrypt('password123'),
            'role' => 'admin',
            'is_active' => true,
        ]);

        Admin::create([
            'user_id' => $this->adminUser->id,
            'sekolah_id' => $this->sekolah->id,
            'jabatan' => 'Admin PKL',
        ]);
    }

    public function test_admin_can_create_pkl_period(): void
    {
        Sanctum::actingAs($this->adminUser);

        $response = $this->postJson('/api/admin/periods', [
            'name' => 'PKL 2026/2027 Angkatan 1',
            'start_date' => '2026-07-01',
            'end_date' => '2026-12-31',
            'status' => 'active',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'PKL 2026/2027 Angkatan 1')
            ->assertJsonPath('data.sekolah_id', $this->sekolah->id);

        $this->assertDatabaseHas('pkl_periods', [
            'name' => 'PKL 2026/2027 Angkatan 1',
            'sekolah_id' => $this->sekolah->id,
            'status' => 'active',
        ]);
    }

    public function test_cannot_create_period_with_invalid_dates(): void
    {
        Sanctum::actingAs($this->adminUser);

        // end_date before start_date
        $response = $this->postJson('/api/admin/periods', [
            'name' => 'PKL Invalid Date',
            'start_date' => '2026-12-31',
            'end_date' => '2026-07-01',
            'status' => 'active',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['end_date']);
    }

    public function test_admin_can_list_pkl_periods(): void
    {
        Sanctum::actingAs($this->adminUser);

        PklPeriod::create([
            'sekolah_id' => $this->sekolah->id,
            'name' => 'PKL Periode A',
            'start_date' => '2026-01-01',
            'end_date' => '2026-06-30',
            'status' => 'completed',
        ]);

        $response = $this->getJson('/api/admin/periods');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data');
    }
}
