<?php

namespace Tests\Feature;

use App\Models\Perusahaan;
use App\Models\Sekolah;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAccountSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_registration_endpoint_is_not_available(): void
    {
        $this->postJson('/api/v1/register', [
            'name' => 'Public User',
            'email' => 'public@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'admin',
        ])->assertNotFound();
    }

    public function test_anonymous_user_cannot_create_an_account(): void
    {
        $this->postJson('/api/admin/users', [
            'name' => 'Unauthorized User',
            'email' => 'unauthorized@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'admin',
        ])->assertUnauthorized();
    }

    public function test_admin_cannot_create_another_admin_through_user_endpoint(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'Second Admin',
            'email' => 'second-admin@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'admin',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['role']);
    }

    public function test_admin_can_create_a_non_admin_account(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
        ]);
        $sekolah = Sekolah::create([
            'npsn' => '12345678',
            'nama' => 'SMK Test',
            'jenjang' => 'SMK',
            'alamat' => 'Jl. Test',
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'New Student',
            'email' => 'new-student@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'siswa',
            'nisn' => '1234567890',
            'kelas' => 'XI RPL 1',
            'sekolah_id' => $sekolah->id,
            'jurusan' => 'RPL',
        ])->assertCreated()
            ->assertJsonPath('data.profile.nisn', '1234567890');

        $this->assertDatabaseHas('users', [
            'email' => 'new-student@example.test',
            'role' => 'siswa',
        ]);
        $this->assertDatabaseHas('siswas', [
            'nisn' => '1234567890',
            'kelas' => 'XI RPL 1',
        ]);
    }

    public function test_role_specific_profile_fields_are_required(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'Incomplete Student',
            'email' => 'incomplete-student@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'siswa',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['nisn', 'kelas', 'sekolah_id']);

        $this->assertDatabaseMissing('users', [
            'email' => 'incomplete-student@example.test',
        ]);
    }

    public function test_account_form_enforces_name_nisn_and_indonesian_phone_validation(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
        ]);
        $sekolah = Sekolah::create([
            'npsn' => '11223344',
            'nama' => 'SMK Validation Test',
            'jenjang' => 'SMK',
            'alamat' => 'Jl. Validation',
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => str_repeat('A', 101),
            'email' => 'invalid-student@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'siswa',
            'nisn' => '12345',
            'kelas' => 'XI RPL 1',
            'sekolah_id' => $sekolah->id,
            'no_telp' => '12345',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'nisn', 'no_telp']);
    }

    public function test_admin_can_create_guru_and_mentor_with_their_profiles(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
        ]);
        $sekolah = Sekolah::create([
            'npsn' => '87654321',
            'nama' => 'SMK Guru Test',
            'jenjang' => 'SMK',
            'alamat' => 'Jl. Guru',
            'is_active' => true,
        ]);
        $perusahaan = Perusahaan::create([
            'nama' => 'PT Mentor Test',
            'alamat' => 'Jl. Mentor',
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'Guru Baru',
            'email' => 'guru-baru@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'guru',
            'sekolah_id' => $sekolah->id,
            'nip' => '198001012010011001',
        ])->assertCreated()
            ->assertJsonPath('data.profile.nip', '198001012010011001');

        $this->postJson('/api/admin/users', [
            'name' => 'Mentor Baru',
            'email' => 'mentor-baru@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'mentor',
            'perusahaan_id' => $perusahaan->id,
            'nomor_surat_balasan' => 'SM-001/PKL/2026',
            'jabatan' => 'Pembimbing PKL',
        ])->assertCreated()
            ->assertJsonPath('data.profile.perusahaan_id', $perusahaan->id)
            ->assertJsonPath('data.profile.nomor_surat_balasan', 'SM-001/PKL/2026');

        $this->assertDatabaseHas('gurus', [
            'nip' => '198001012010011001',
            'sekolah_id' => $sekolah->id,
        ]);
        $this->assertDatabaseHas('mentors', [
            'perusahaan_id' => $perusahaan->id,
            'nomor_surat_balasan' => 'SM-001/PKL/2026',
            'jabatan' => 'Pembimbing PKL',
        ]);
    }

    public function test_mentor_requires_nomor_surat_balasan(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
        ]);
        $perusahaan = Perusahaan::create([
            'nama' => 'PT Surat Test',
            'alamat' => 'Jl. Surat',
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'Mentor Tanpa Surat',
            'email' => 'mentor-tanpa-surat@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'mentor',
            'perusahaan_id' => $perusahaan->id,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['nomor_surat_balasan']);
    }

    public function test_user_role_cannot_be_changed_through_general_update_endpoint(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
        ]);
        $student = User::factory()->create([
            'role' => 'siswa',
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/users/{$student->id}", [
            'role' => 'admin',
        ])->assertOk();

        $this->assertDatabaseHas('users', [
            'id' => $student->id,
            'role' => 'siswa',
        ]);
    }
}
