<?php

namespace Tests\Feature;

use App\Models\DailyJournal;
use App\Models\Mentor;
use App\Models\Perusahaan;
use App\Models\PklPeriod;
use App\Models\Placement;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class JournalIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $studentUser;
    private User $mentorUser;
    private Siswa $siswa;
    private Mentor $mentor;
    private Placement $placement;

    protected function setUp(): void
    {
        parent::setUp();

        $sekolah = Sekolah::create([
            'nama' => 'SMK Test',
            'npsn' => '12345678',
            'jenjang' => 'SMK',
            'alamat' => 'Jl Test',
        ]);

        $company = Perusahaan::create([
            'nama' => 'PT Test',
            'bidang_usaha' => 'IT',
            'alamat' => 'Jl Company',
        ]);

        $this->studentUser = User::create([
            'name' => 'Student Test',
            'email' => 'student@test.com',
            'password' => bcrypt('password'),
            'role' => 'siswa',
            'is_active' => true,
        ]);

        $this->siswa = Siswa::create([
            'user_id' => $this->studentUser->id,
            'sekolah_id' => $sekolah->id,
            'nis' => '123456',
            'jurusan' => 'RPL',
        ]);

        $this->mentorUser = User::create([
            'name' => 'Mentor Test',
            'email' => 'mentor@test.com',
            'password' => bcrypt('password'),
            'role' => 'mentor',
            'is_active' => true,
        ]);

        $this->mentor = Mentor::create([
            'user_id' => $this->mentorUser->id,
            'perusahaan_id' => $company->id,
            'nama' => 'Mentor Test',
            'jabatan' => 'Manager',
            'no_telp' => '08123',
        ]);

        $teacherUser = User::create([
            'name' => 'Teacher Test',
            'email' => 'teacher@test.com',
            'password' => bcrypt('password'),
            'role' => 'guru',
            'is_active' => true,
        ]);

        $teacher = DB::table('gurus')->insertGetId([
            'user_id' => $teacherUser->id,
            'sekolah_id' => $sekolah->id,
            'nip' => '123456789',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $period = PklPeriod::create([
            'sekolah_id' => $sekolah->id,
            'name' => 'PKL 2024/2025',
            'start_date' => now()->subMonth(),
            'end_date' => now()->addMonth(),
            'status' => 'active',
        ]);

        $this->placement = Placement::create([
            'siswa_id' => $this->siswa->id,
            'pkl_period_id' => $period->id,
            'perusahaan_id' => $company->id,
            'teacher_id' => $teacher,
            'mentor_id' => $this->mentor->id,
            'start_date' => now()->subWeek(),
            'status' => 'active',
        ]);
    }

    public function test_student_can_create_journal(): void
    {
        $response = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/journals', [
                'local_date' => now()->subDay()->format('Y-m-d'),
                'description' => str_repeat('This is my daily journal entry about work activities. ', 10),
            ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'message',
                'data' => [
                    'id',
                    'placement_id',
                    'local_date',
                    'description',
                    'status',
                ],
            ]);

        $this->assertDatabaseHas('daily_journals', [
            'placement_id' => $this->placement->id,
            'status' => 'pending',
        ]);
    }

    public function test_student_cannot_create_duplicate_journal(): void
    {
        $date = now()->subDay()->format('Y-m-d');

        DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => $date,
            'description' => str_repeat('Existing journal. ', 10),
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        $response = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/journals', [
                'local_date' => $date,
                'description' => str_repeat('New journal attempt. ', 10),
            ]);

        $response->assertStatus(409)
            ->assertJson(['message' => 'Journal for this date already exists']);
    }

    public function test_student_can_update_pending_journal(): void
    {
        $journal = DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDay(),
            'description' => str_repeat('Original description. ', 10),
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        $response = $this->actingAs($this->studentUser, 'sanctum')
            ->patchJson("/api/student/journals/{$journal->id}", [
                'description' => str_repeat('Updated description with more details. ', 10),
            ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('daily_journals', [
            'id' => $journal->id,
            'status' => 'pending',
        ]);
    }

    public function test_student_cannot_update_approved_journal(): void
    {
        $journal = DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDay(),
            'description' => str_repeat('Approved journal. ', 10),
            'status' => 'approved',
            'submitted_at' => now(),
            'verified_at' => now(),
        ]);

        $response = $this->actingAs($this->studentUser, 'sanctum')
            ->patchJson("/api/student/journals/{$journal->id}", [
                'description' => str_repeat('Trying to update. ', 10),
            ]);

        $response->assertStatus(409)
            ->assertJson(['message' => 'Cannot edit approved journal']);
    }

    public function test_mentor_can_view_assigned_journals(): void
    {
        DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDay(),
            'description' => str_repeat('Journal entry. ', 10),
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        $response = $this->actingAs($this->mentorUser, 'sanctum')
            ->getJson('/api/mentor/journals');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'placement_id',
                        'local_date',
                        'description',
                        'status',
                    ],
                ],
            ]);
    }

    public function test_mentor_can_approve_journal(): void
    {
        $journal = DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDay(),
            'description' => str_repeat('Journal to approve. ', 10),
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        $response = $this->actingAs($this->mentorUser, 'sanctum')
            ->postJson("/api/mentor/journals/{$journal->id}/review", [
                'decision' => 'approved',
                'comment' => 'Good work!',
            ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('daily_journals', [
            'id' => $journal->id,
            'status' => 'approved',
            'reviewed_by' => $this->mentorUser->id,
        ]);

        $this->assertDatabaseHas('journal_reviews', [
            'journal_id' => $journal->id,
            'reviewer_id' => $this->mentorUser->id,
            'decision' => 'approved',
        ]);
    }

    public function test_mentor_can_request_revision(): void
    {
        $journal = DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDay(),
            'description' => str_repeat('Journal needs revision. ', 10),
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        $response = $this->actingAs($this->mentorUser, 'sanctum')
            ->postJson("/api/mentor/journals/{$journal->id}/review", [
                'decision' => 'revision_required',
                'comment' => 'Please add more details about the tasks.',
            ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('daily_journals', [
            'id' => $journal->id,
            'status' => 'revision_required',
        ]);
    }

    public function test_mentor_can_bulk_approve_journals(): void
    {
        $journal1 = DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDays(3),
            'description' => str_repeat('Journal 1. ', 10),
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        $journal2 = DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDays(2),
            'description' => str_repeat('Journal 2. ', 10),
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        $response = $this->actingAs($this->mentorUser, 'sanctum')
            ->postJson('/api/mentor/journals/bulk-review', [
                'journal_ids' => [$journal1->id, $journal2->id],
                'decision' => 'approved',
                'comment' => 'All approved!',
            ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'data' => [
                    'results',
                    'summary' => [
                        'total',
                        'success',
                        'failure',
                    ],
                ],
            ]);

        $this->assertDatabaseHas('daily_journals', [
            'id' => $journal1->id,
            'status' => 'approved',
        ]);

        $this->assertDatabaseHas('daily_journals', [
            'id' => $journal2->id,
            'status' => 'approved',
        ]);
    }
}
