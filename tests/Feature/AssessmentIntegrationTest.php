<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Assessment;
use App\Models\AssessmentScheme;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Perusahaan;
use App\Models\PklPeriod;
use App\Models\Placement;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AssessmentIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private User $mentorUser;
    private User $otherMentorUser;
    private User $teacherUser;
    private User $otherTeacherUser;
    private User $studentUser;
    private PklPeriod $period;
    private Placement $placement;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');

        $sekolah = Sekolah::create([
            'npsn' => '12345678',
            'nama' => 'SMK Negeri 1 Test',
            'jenjang' => 'SMK',
            'alamat' => 'Jl. Pendidikan No. 1',
            'is_active' => true,
        ]);

        $this->adminUser = User::create([
            'name' => 'Admin Test',
            'email' => 'admin@test.com',
            'password' => bcrypt('password'),
            'role' => 'admin',
            'is_active' => true,
        ]);
        Admin::create([
            'user_id' => $this->adminUser->id,
            'sekolah_id' => $sekolah->id,
            'jabatan' => 'Staff Hubin',
        ]);

        $company = Perusahaan::create([
            'nama' => 'PT Teknologi Nusantara',
            'bidang_usaha' => 'Software',
            'alamat' => 'Jl. Sudirman No. 1',
            'radius_absensi' => 100,
            'is_active' => true,
        ]);

        $this->studentUser = User::create([
            'name' => 'Student Test',
            'email' => 'student@test.com',
            'password' => bcrypt('password'),
            'role' => 'siswa',
            'is_active' => true,
        ]);
        $siswa = Siswa::create([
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
        $mentor = Mentor::create([
            'user_id' => $this->mentorUser->id,
            'perusahaan_id' => $company->id,
            'jabatan' => 'Engineering Manager',
        ]);

        $this->otherMentorUser = User::create([
            'name' => 'Other Mentor',
            'email' => 'other.mentor@test.com',
            'password' => bcrypt('password'),
            'role' => 'mentor',
            'is_active' => true,
        ]);
        Mentor::create([
            'user_id' => $this->otherMentorUser->id,
            'perusahaan_id' => $company->id,
            'jabatan' => 'Tech Lead',
        ]);

        $this->teacherUser = User::create([
            'name' => 'Teacher Test',
            'email' => 'teacher@test.com',
            'password' => bcrypt('password'),
            'role' => 'guru',
            'is_active' => true,
        ]);
        $guru = Guru::create([
            'user_id' => $this->teacherUser->id,
            'sekolah_id' => $sekolah->id,
            'nip' => '198001012005011001',
            'bidang_keahlian' => 'RPL',
        ]);

        $this->otherTeacherUser = User::create([
            'name' => 'Other Teacher',
            'email' => 'other.teacher@test.com',
            'password' => bcrypt('password'),
            'role' => 'guru',
            'is_active' => true,
        ]);
        Guru::create([
            'user_id' => $this->otherTeacherUser->id,
            'sekolah_id' => $sekolah->id,
            'nip' => '198001012005011002',
            'bidang_keahlian' => 'TKJ',
        ]);

        $this->period = PklPeriod::create([
            'sekolah_id' => $sekolah->id,
            'name' => 'PKL 2026/2027',
            'start_date' => now()->subMonth(),
            'end_date' => now()->addMonths(5),
            'status' => 'active',
        ]);

        $this->placement = Placement::create([
            'siswa_id' => $siswa->id,
            'pkl_period_id' => $this->period->id,
            'perusahaan_id' => $company->id,
            'teacher_id' => $guru->id,
            'mentor_id' => $mentor->id,
            'start_date' => now()->subWeek(),
            'status' => 'active',
        ]);
    }

    public function test_admin_can_create_assessment_scheme_and_reject_invalid_weights(): void
    {
        $invalid = $this->actingAs($this->adminUser, 'sanctum')
            ->postJson('/api/admin/assessment-schemes', [
                'period_id' => $this->period->id,
                'name' => 'Invalid Weights Scheme',
                'weight_technical' => 50,
                'weight_attitude' => 20,
                'weight_academic' => 20,
                'weight_report' => 20,
            ]);

        $invalid->assertStatus(422)
            ->assertJsonValidationErrors(['weights']);

        $valid = $this->actingAs($this->adminUser, 'sanctum')
            ->postJson('/api/admin/assessment-schemes', [
                'period_id' => $this->period->id,
                'name' => 'Rubrik PKL Standar',
                'weight_technical' => 40,
                'weight_attitude' => 20,
                'weight_academic' => 20,
                'weight_report' => 20,
                'max_score' => 100,
            ]);

        $valid->assertStatus(201)
            ->assertJsonPath('data.version', 1)
            ->assertJsonPath('data.weight_technical', 40);
    }

    public function test_mentor_and_teacher_scoring_workflow_with_finalization_and_release(): void
    {
        $scheme = AssessmentScheme::create([
            'period_id' => $this->period->id,
            'name' => 'Rubrik Standar',
            'version' => 1,
            'weight_technical' => 40,
            'weight_attitude' => 20,
            'weight_academic' => 20,
            'weight_report' => 20,
            'max_score' => 100,
        ]);

        // Mentor views/initializes assessment for assigned placement
        $mentorFetch = $this->actingAs($this->mentorUser, 'sanctum')
            ->getJson("/api/mentor/placements/{$this->placement->id}/assessment");

        $mentorFetch->assertStatus(200)
            ->assertJsonPath('data.status', 'draft');

        $assessmentId = $mentorFetch->json('data.id');

        // Unassigned mentor cannot score
        $this->actingAs($this->otherMentorUser, 'sanctum')
            ->putJson("/api/mentor/assessments/{$assessmentId}/scores/industry", [
                'technical' => ['score' => 80],
            ])
            ->assertStatus(403);

        // Score above max_score is rejected
        $this->actingAs($this->mentorUser, 'sanctum')
            ->putJson("/api/mentor/assessments/{$assessmentId}/scores/industry", [
                'technical' => ['score' => 105],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['technical']);

        // Assigned mentor submits technical & attitude
        $this->actingAs($this->mentorUser, 'sanctum')
            ->putJson("/api/mentor/assessments/{$assessmentId}/scores/industry", [
                'technical' => ['score' => 90, 'comment' => 'Keterampilan teknis sangat baik'],
                'attitude' => ['score' => 85, 'comment' => 'Disiplin dan kooperatif'],
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'scoring');

        // Scheme weights are frozen once scoring begins
        $this->actingAs($this->adminUser, 'sanctum')
            ->patchJson("/api/admin/assessment-schemes/{$scheme->id}", [
                'weight_technical' => 50,
                'weight_attitude' => 10,
                'weight_academic' => 20,
                'weight_report' => 20,
            ])
            ->assertStatus(409);

        // Cannot finalize while academic & report are still missing
        $this->actingAs($this->mentorUser, 'sanctum')
            ->postJson("/api/mentor/assessments/{$assessmentId}/finalize")
            ->assertStatus(409);

        // Unassigned teacher cannot score
        $this->actingAs($this->otherTeacherUser, 'sanctum')
            ->putJson("/api/teacher/assessments/{$assessmentId}/scores/academic", [
                'academic' => ['score' => 80],
            ])
            ->assertStatus(403);

        // Assigned teacher submits academic & report
        $this->actingAs($this->teacherUser, 'sanctum')
            ->putJson("/api/teacher/assessments/{$assessmentId}/scores/academic", [
                'academic' => ['score' => 80, 'comment' => 'Pemahaman teori baik'],
                'report' => ['score' => 75, 'comment' => 'Laporan rapi'],
            ])
            ->assertStatus(200);

        // Teacher finalizes: 90*0.4 + 85*0.2 + 80*0.2 + 75*0.2 = 36 + 17 + 16 + 15 = 84
        $finalizeResponse = $this->actingAs($this->teacherUser, 'sanctum')
            ->postJson("/api/teacher/assessments/{$assessmentId}/finalize");

        $finalizeResponse->assertStatus(200)
            ->assertJsonPath('data.status', 'finalized')
            ->assertJsonPath('data.calculated_total', 84);

        $this->assertDatabaseHas('assessment_finalizations', [
            'assessment_id' => $assessmentId,
            'actor_id' => $this->teacherUser->id,
            'source' => 'normal',
        ]);

        // Locked against further edits after finalization
        $this->actingAs($this->mentorUser, 'sanctum')
            ->putJson("/api/mentor/assessments/{$assessmentId}/scores/industry", [
                'technical' => ['score' => 100],
            ])
            ->assertStatus(409);

        // Student cannot see finalized (not yet released) assessment
        $this->actingAs($this->studentUser, 'sanctum')
            ->getJson('/api/student/assessments')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');

        // Admin releases assessment
        $this->actingAs($this->adminUser, 'sanctum')
            ->postJson("/api/admin/assessments/{$assessmentId}/release")
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'released');

        // Student now sees released assessment
        $this->actingAs($this->studentUser, 'sanctum')
            ->getJson('/api/student/assessments')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.calculated_total', 84);
    }

    public function test_admin_can_emergency_finalize_with_evidence_and_partial_existing_scores(): void
    {
        AssessmentScheme::create([
            'period_id' => $this->period->id,
            'name' => 'Rubrik Standar',
            'version' => 1,
            'weight_technical' => 40,
            'weight_attitude' => 20,
            'weight_academic' => 20,
            'weight_report' => 20,
            'max_score' => 100,
        ]);

        // Teacher submits academic & report scores; mentor becomes inactive/unavailable
        $assessment = Assessment::create([
            'placement_id' => $this->placement->id,
            'scheme_id' => AssessmentScheme::first()->id,
            'status' => 'draft',
        ]);

        $this->actingAs($this->teacherUser, 'sanctum')
            ->putJson("/api/teacher/assessments/{$assessment->id}/scores/academic", [
                'academic' => ['score' => 85],
                'report' => ['score' => 85],
            ])
            ->assertStatus(200);

        // Missing technical & attitude in emergency finalize must fail with 409 and leave no orphan attachment
        $evidenceBad = UploadedFile::fake()->create('berita_acara.pdf', 100, 'application/pdf');
        $this->actingAs($this->adminUser, 'sanctum')
            ->postJson("/api/admin/assessments/{$this->placement->id}/emergency-finalize", [
                'reason' => 'Mentor industri tidak aktif sebelum batas akhir penilaian.',
                'evidence' => $evidenceBad,
            ])
            ->assertStatus(409);

        $this->assertDatabaseCount('attachments', 0);

        // Emergency finalize providing missing mentor scores + official PDF evidence
        $evidence = UploadedFile::fake()->create('berita_acara.pdf', 120, 'application/pdf');
        $response = $this->actingAs($this->adminUser, 'sanctum')
            ->postJson("/api/admin/assessments/{$this->placement->id}/emergency-finalize", [
                'reason' => 'Mentor industri berhalangan tetap; nilai diinput berdasarkan dokumen resmi perusahaan.',
                'evidence' => $evidence,
                'scores' => [
                    'technical' => ['score' => 80, 'comment' => 'Sesuai rekap fisik industri'],
                    'attitude' => ['score' => 90, 'comment' => 'Sesuai rekap fisik industri'],
                ],
            ]);

        // 80*0.4 + 90*0.2 + 85*0.2 + 85*0.2 = 32 + 18 + 17 + 17 = 84
        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'finalized')
            ->assertJsonPath('data.calculated_total', 84);

        $this->assertDatabaseHas('assessment_finalizations', [
            'assessment_id' => $assessment->id,
            'actor_id' => $this->adminUser->id,
            'source' => 'emergency',
        ]);

        $this->assertDatabaseCount('attachments', 1);
    }
}
