<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Perusahaan;
use App\Models\PklPeriod;
use App\Models\Placement;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PlacementIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private Sekolah $sekolah;
    private Perusahaan $perusahaanA;
    private Perusahaan $perusahaanB;
    private Siswa $siswa;
    private Guru $guru;
    private Mentor $mentorA;
    private Mentor $mentorB;
    private PklPeriod $period;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Create Sekolah
        $this->sekolah = Sekolah::create([
            'npsn' => '12345678',
            'nama' => 'SMK Negeri 1 Test',
            'jenjang' => 'SMK',
            'alamat' => 'Jl. Pendidikan No. 1',
            'is_active' => true,
        ]);

        // 2. Create Admin
        $this->adminUser = User::create([
            'name' => 'Admin Test',
            'email' => 'admin@test.com',
            'password' => bcrypt('password123'),
            'role' => 'admin',
            'is_active' => true,
        ]);
        Admin::create([
            'user_id' => $this->adminUser->id,
            'sekolah_id' => $this->sekolah->id,
            'jabatan' => 'Staff Hubin',
        ]);

        // 3. Create Companies
        $this->perusahaanA = Perusahaan::create([
            'nama' => 'PT Teknologi Jaya',
            'bidang_usaha' => 'IT Software',
            'alamat' => 'Jl. Bisnis No. 10',
            'radius_absensi' => 100,
            'is_active' => true,
        ]);

        $this->perusahaanB = Perusahaan::create([
            'nama' => 'PT Solusi Pratama',
            'bidang_usaha' => 'IT Network',
            'alamat' => 'Jl. Industri No. 20',
            'radius_absensi' => 150,
            'is_active' => true,
        ]);

        // 4. Create Siswa
        $siswaUser = User::create([
            'name' => 'Budi Siswa',
            'email' => 'budi@test.com',
            'password' => bcrypt('password123'),
            'role' => 'siswa',
            'is_active' => true,
        ]);
        $this->siswa = Siswa::create([
            'user_id' => $siswaUser->id,
            'sekolah_id' => $this->sekolah->id,
            'nis' => 'NIS001',
            'jurusan' => 'RPL',
        ]);

        // 5. Create Guru
        $guruUser = User::create([
            'name' => 'Pak Joko Guru',
            'email' => 'joko@test.com',
            'password' => bcrypt('password123'),
            'role' => 'guru',
            'is_active' => true,
        ]);
        $this->guru = Guru::create([
            'user_id' => $guruUser->id,
            'sekolah_id' => $this->sekolah->id,
            'nip' => '198001012005011001',
            'bidang_keahlian' => 'RPL',
        ]);

        // 6. Create Mentors
        $mentorUserA = User::create([
            'name' => 'Pak Rudi Mentor A',
            'email' => 'rudi@perusahaana.com',
            'password' => bcrypt('password123'),
            'role' => 'mentor',
            'is_active' => true,
        ]);
        $this->mentorA = Mentor::create([
            'user_id' => $mentorUserA->id,
            'perusahaan_id' => $this->perusahaanA->id,
            'jabatan' => 'Lead Developer',
        ]);

        $mentorUserB = User::create([
            'name' => 'Bu Ani Mentor B',
            'email' => 'ani@perusahaanb.com',
            'password' => bcrypt('password123'),
            'role' => 'mentor',
            'is_active' => true,
        ]);
        $this->mentorB = Mentor::create([
            'user_id' => $mentorUserB->id,
            'perusahaan_id' => $this->perusahaanB->id,
            'jabatan' => 'Senior Engineer',
        ]);

        // 7. Create PKL Period
        $this->period = PklPeriod::create([
            'sekolah_id' => $this->sekolah->id,
            'name' => 'PKL Semester Ganjil 2026/2027',
            'start_date' => '2026-07-01',
            'end_date' => '2026-12-31',
            'status' => 'active',
        ]);
    }

    public function test_admin_can_create_placement(): void
    {
        Sanctum::actingAs($this->adminUser);

        $response = $this->postJson('/api/admin/placements', [
            'siswa_id' => $this->siswa->id,
            'pkl_period_id' => $this->period->id,
            'perusahaan_id' => $this->perusahaanA->id,
            'teacher_id' => $this->guru->id,
            'mentor_id' => $this->mentorA->id,
            'start_date' => '2026-07-01',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.perusahaan.id', $this->perusahaanA->id);

        $this->assertDatabaseHas('placements', [
            'siswa_id' => $this->siswa->id,
            'perusahaan_id' => $this->perusahaanA->id,
            'status' => 'active',
        ]);

        $this->assertDatabaseHas('placement_assignments', [
            'role' => 'teacher',
            'user_id' => $this->guru->user_id,
        ]);

        $this->assertDatabaseHas('placement_assignments', [
            'role' => 'mentor',
            'user_id' => $this->mentorA->user_id,
        ]);
    }

    public function test_cannot_create_duplicate_active_placement_for_same_student(): void
    {
        Sanctum::actingAs($this->adminUser);

        // First placement
        Placement::create([
            'siswa_id' => $this->siswa->id,
            'pkl_period_id' => $this->period->id,
            'perusahaan_id' => $this->perusahaanA->id,
            'start_date' => '2026-07-01',
            'status' => 'active',
        ]);

        // Attempt second active placement
        $response = $this->postJson('/api/admin/placements', [
            'siswa_id' => $this->siswa->id,
            'pkl_period_id' => $this->period->id,
            'perusahaan_id' => $this->perusahaanB->id,
            'start_date' => '2026-08-01',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['siswa_id']);
    }

    public function test_admin_can_transfer_placement_atomically(): void
    {
        Sanctum::actingAs($this->adminUser);

        // Existing placement
        $initialPlacement = Placement::create([
            'siswa_id' => $this->siswa->id,
            'pkl_period_id' => $this->period->id,
            'perusahaan_id' => $this->perusahaanA->id,
            'teacher_id' => $this->guru->id,
            'mentor_id' => $this->mentorA->id,
            'start_date' => '2026-07-01',
            'status' => 'active',
        ]);

        $response = $this->postJson("/api/admin/placements/{$initialPlacement->id}/transfer", [
            'new_perusahaan_id' => $this->perusahaanB->id,
            'new_mentor_id' => $this->mentorB->id,
            'transfer_date' => '2026-09-01',
            'reason' => 'Perusahaan A relokasi ke luar kota',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.perusahaan.id', $this->perusahaanB->id);

        // Old placement must be moved and closed
        $initialPlacement->refresh();
        $this->assertEquals('moved', $initialPlacement->status);
        $this->assertEquals('2026-09-01', $initialPlacement->end_date->format('Y-m-d'));
        $this->assertEquals('Perusahaan A relokasi ke luar kota', $initialPlacement->reason);

        // Exactly one active placement now
        $this->assertEquals(
            1,
            Placement::where('siswa_id', $this->siswa->id)->where('status', 'active')->count()
        );
    }

    public function test_admin_can_terminate_placement(): void
    {
        Sanctum::actingAs($this->adminUser);

        $placement = Placement::create([
            'siswa_id' => $this->siswa->id,
            'pkl_period_id' => $this->period->id,
            'perusahaan_id' => $this->perusahaanA->id,
            'start_date' => '2026-07-01',
            'status' => 'active',
        ]);

        $response = $this->postJson("/api/admin/placements/{$placement->id}/terminate", [
            'end_date' => '2026-08-15',
            'reason' => 'Siswa mengundurkan diri atas permintaan orang tua',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        $placement->refresh();
        $this->assertEquals('terminated', $placement->status);
        $this->assertEquals('2026-08-15', $placement->end_date->format('Y-m-d'));
        $this->assertEquals('Siswa mengundurkan diri atas permintaan orang tua', $placement->reason);
    }
}
