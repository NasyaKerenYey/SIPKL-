<?php

namespace Tests\Feature;

use App\Mail\AccountActivationInvitation;
use App\Models\Guru;
use App\Models\Perusahaan;
use App\Models\Sekolah;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAccountSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_invite_siswa(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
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
            'role' => 'siswa',
            'sekolah_id' => $sekolah->id,
        ])->assertCreated();

        $this->assertDatabaseHas('users', [
            'email' => 'new-student@example.test',
            'role' => 'siswa',
            'is_active' => false,
        ]);

        Mail::assertSent(AccountActivationInvitation::class);
    }

    public function test_admin_cannot_invite_student_without_sekolah(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'New Student',
            'email' => 'new-student@example.test',
            'role' => 'siswa',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['sekolah_id']);
    }

    public function test_admin_can_invite_guru_by_nuptk(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $sekolah = Sekolah::create([
            'npsn' => '87654321',
            'nama' => 'SMK Guru Test',
            'jenjang' => 'SMK',
            'alamat' => 'Jl. Guru',
            'is_active' => true,
        ]);
        $guru = Guru::create([
            'nuptk' => '0123456789',
            'nip' => '198001012010011001',
            'sekolah_id' => $sekolah->id,
            'user_id' => User::factory()->create([
                'role' => 'guru',
                'is_active' => false,
            ])->id,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'Existing Guru',
            'email' => $guru->user->email,
            'role' => 'guru',
            'nuptk' => '0123456789',
        ])->assertCreated();

        $this->assertDatabaseHas('users', [
            'id' => $guru->user_id,
            'role' => 'guru',
            'is_active' => false,
        ]);

        Mail::assertSent(AccountActivationInvitation::class);
    }

    public function test_admin_cannot_invite_guru_with_nonexistent_nuptk(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'Nonexistent Guru',
            'email' => 'guru@example.test',
            'role' => 'guru',
            'nuptk' => 'nonexistent',
        ])->assertStatus(422);
    }

    public function test_admin_cannot_invite_already_active_guru(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $sekolah = Sekolah::create(['npsn' => '11111111', 'nama' => 'SMK Test', 'jenjang' => 'SMK', 'alamat' => 'Jl. Test', 'is_active' => true]);
        $user = User::factory()->create(['role' => 'guru', 'is_active' => true]);
        Guru::create(['nuptk' => '9988776655', 'sekolah_id' => $sekolah->id, 'user_id' => $user->id]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'Already Active Guru',
            'email' => $user->email,
            'role' => 'guru',
            'nuptk' => '9988776655',
        ])->assertStatus(422);
    }

    public function test_admin_can_invite_mentor(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $perusahaan = Perusahaan::create([
            'nama' => 'PT Mentor Test',
            'alamat' => 'Jl. Mentor',
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'New Mentor',
            'email' => 'new-mentor@example.test',
            'role' => 'mentor',
            'no_telp' => '081234567890',
        ])->assertCreated();

        $this->assertDatabaseHas('users', [
            'email' => 'new-mentor@example.test',
            'role' => 'mentor',
            'is_active' => false,
        ]);

        Mail::assertSent(AccountActivationInvitation::class);
    }

    public function test_resend_activation_for_pending_user(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $user = User::factory()->create(['role' => 'siswa', 'is_active' => false]);
        $sekolah = Sekolah::create(['npsn' => '22222222', 'nama' => 'SMK Resend', 'jenjang' => 'SMK', 'alamat' => 'Jl. Resend', 'is_active' => true]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/users/{$user->id}/resend-activation")->assertOk();

        Mail::assertSent(AccountActivationInvitation::class, 1);
    }

    public function test_cannot_resend_for_already_active_user(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $user = User::factory()->create(['role' => 'siswa', 'is_active' => true]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/users/{$user->id}/resend-activation")->assertStatus(422);
    }

    public function test_public_check_activation_token_valid(): void
    {
        $user = User::factory()->create(['role' => 'siswa', 'is_active' => false]);
        $token = 'a'.str_repeat('b', 63);
        $user->update(['activation_token' => hash('sha256', $token), 'activation_token_expires_at' => now()->addHours(24)]);

        $this->getJson("/api/auth/activation/check?token={$token}")->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.role', 'siswa');
    }

    public function test_public_check_activation_token_invalid(): void
    {
        $response = $this->getJson('/api/auth/activation/check?token=invalidtoken');
        $response->assertStatus(422);
        $response->assertJsonPath('success', false);
    }

    public function test_public_check_activation_token_used(): void
    {
        $user = User::factory()->create(['role' => 'siswa', 'is_active' => true]);
        $token = 'a'.str_repeat('b', 63);
        $user->update(['activation_token' => hash('sha256', $token), 'activation_token_used_at' => now()]);

        $this->getJson("/api/auth/activation/check?token={$token}")->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    public function test_public_check_activation_token_expired(): void
    {
        $user = User::factory()->create(['role' => 'siswa', 'is_active' => false]);
        $token = 'a'.str_repeat('b', 63);
        $user->update(['activation_token' => hash('sha256', $token), 'activation_token_expires_at' => now()->subHours(1)]);

        $this->getJson("/api/auth/activation/check?token={$token}")->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    public function test_public_activate_account(): void
    {
        Mail::fake();

        $sekolah = Sekolah::create(['npsn' => '33333333', 'nama' => 'SMK Activate', 'jenjang' => 'SMK', 'alamat' => 'Jl. Activate', 'is_active' => true]);
        $user = User::factory()->create(['role' => 'siswa', 'is_active' => false, 'activation_metadata' => ['sekolah_id' => $sekolah->id]]);
        $token = 'c'.str_repeat('d', 63);
        $user->update(['activation_token' => hash('sha256', $token), 'activation_token_expires_at' => now()->addHours(24)]);

        $this->postJson('/api/auth/password/activate', [
            'token' => $token,
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'nisn' => '1234567890',
            'nis' => '2024010001',
            'kelas' => 'XI RPL 1',
            'jurusan' => 'RPL',
        ])->assertNoContent();

        $user->refresh();
        $this->assertTrue($user->is_active);
        $this->assertNotNull($user->activation_token_used_at);
        $this->assertDatabaseHas('siswas', [
            'user_id' => $user->id,
            'nisn' => '1234567890',
            'nis' => '2024010001',
        ]);
    }

    public function test_public_activate_account_rejects_used_token(): void
    {
        $user = User::factory()->create(['role' => 'siswa', 'is_active' => true]);
        $token = 'e'.str_repeat('f', 63);
        $user->update(['activation_token' => hash('sha256', $token), 'activation_token_used_at' => now()]);

        $this->postJson('/api/auth/password/activate', [
            'token' => $token,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Token aktivasi sudah pernah digunakan');
    }

    public function test_public_activate_account_rejects_expired_token(): void
    {
        $user = User::factory()->create(['role' => 'siswa', 'is_active' => false]);
        $token = 'g'.str_repeat('h', 63);
        $user->update(['activation_token' => hash('sha256', $token), 'activation_token_expires_at' => now()->subHours(1)]);

        $this->postJson('/api/auth/password/activate', [
            'token' => $token,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Token aktivasi sudah kedaluwarsa');
    }

    public function test_pending_user_cannot_login(): void
    {
        $user = User::factory()->create(['role' => 'siswa', 'is_active' => false, 'password' => bcrypt('password123')]);

        $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'password123',
        ])->assertStatus(403)
            ->assertJsonPath('message', 'Akun tidak aktif. Silahkan hubungi Admin.');
    }

    public function test_bulk_invite_teachers_via_csv(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $sekolah = Sekolah::create(['npsn' => '99999999', 'nama' => 'SMK Bulk', 'jenjang' => 'SMK', 'alamat' => 'Jl. Bulk', 'is_active' => true]);

        $user1 = User::factory()->create(['role' => 'guru', 'is_active' => false, 'email' => 'guru1@example.test']);
        $user2 = User::factory()->create(['role' => 'guru', 'is_active' => false, 'email' => 'guru2@example.test']);
        Guru::create(['nuptk' => '1111111111', 'sekolah_id' => $sekolah->id, 'user_id' => $user1->id]);
        Guru::create(['nuptk' => '2222222222', 'sekolah_id' => $sekolah->id, 'user_id' => $user2->id]);

        $csv = "nuptk,email\n1111111111,guru1@example.test\n2222222222,guru2@example.test";
        $file = UploadedFile::fake()->createWithContent('teachers.csv', $csv);

        Sanctum::actingAs($admin);

        $response = $this->postJson('/api/admin/users/bulk-invite-teachers', ['file' => $file])
            ->assertOk()
            ->assertJsonPath('success', true);

        $results = $response->json('data.results');
        $this->assertCount(2, $results);
        $this->assertEquals('sent', $results[0]['status']);
        $this->assertEquals('sent', $results[1]['status']);

        Mail::assertSent(AccountActivationInvitation::class, 2);
    }

    public function test_bulk_invite_rejects_duplicates_in_csv(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $sekolah = Sekolah::create(['npsn' => '88888888', 'nama' => 'SMK Dup', 'jenjang' => 'SMK', 'alamat' => 'Jl. Dup', 'is_active' => true]);
        $user = User::factory()->create(['role' => 'guru', 'is_active' => false, 'email' => 'dup@example.test']);
        Guru::create(['nuptk' => '3333333333', 'sekolah_id' => $sekolah->id, 'user_id' => $user->id]);

        $csv = "nuptk,email\n3333333333,dup@example.test\n3333333333,dup@example.test";
        $file = UploadedFile::fake()->createWithContent('teachers_dup.csv', $csv);

        Sanctum::actingAs($admin);

        $response = $this->postJson('/api/admin/users/bulk-invite-teachers', ['file' => $file])
            ->assertOk();

        $results = $response->json('data.results');
        $this->assertCount(2, $results);
        $this->assertEquals('sent', $results[0]['status']);
        $this->assertEquals('failed', $results[1]['status']);
        $this->assertStringContainsString('duplikat', $results[1]['message']);
    }
}
