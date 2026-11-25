<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Attachment;
use App\Models\DailyJournal;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Perusahaan;
use App\Models\PklPeriod;
use App\Models\Placement;
use App\Models\Project;
use App\Models\ProjectUpdate;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use App\Services\AttachmentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProjectIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private User $otherAdminUser;
    private User $mentorUser;
    private User $otherMentorUser;
    private User $teacherUser;
    private User $otherTeacherUser;
    private User $studentUser;
    private User $otherStudentUser;
    private Perusahaan $company;
    private Perusahaan $otherCompany;
    private Placement $placement;
    private Placement $otherPlacement;
    private PklPeriod $period;
    private PklPeriod $otherPeriod;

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

        $otherSekolah = Sekolah::create([
            'npsn' => '87654321',
            'nama' => 'SMK Negeri 2 Test',
            'jenjang' => 'SMK',
            'alamat' => 'Jl. Pendidikan No. 2',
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

        $this->otherAdminUser = User::create([
            'name' => 'Other Admin',
            'email' => 'other.admin@test.com',
            'password' => bcrypt('password'),
            'role' => 'admin',
            'is_active' => true,
        ]);
        Admin::create([
            'user_id' => $this->otherAdminUser->id,
            'sekolah_id' => $otherSekolah->id,
            'jabatan' => 'Staff Hubin',
        ]);

        $this->company = Perusahaan::create([
            'nama' => 'PT Alpha Tech',
            'bidang_usaha' => 'Software',
            'alamat' => 'Jl. Alpha No. 1',
            'latitude' => -6.200000,
            'longitude' => 106.816666,
            'radius_absensi' => 100,
            'is_active' => true,
        ]);

        $this->otherCompany = Perusahaan::create([
            'nama' => 'PT Beta Corp',
            'bidang_usaha' => 'Network',
            'alamat' => 'Jl. Beta No. 2',
            'radius_absensi' => 100,
            'is_active' => true,
        ]);

        $this->mentorUser = User::create([
            'name' => 'Mentor A',
            'email' => 'mentora@test.com',
            'password' => bcrypt('password'),
            'role' => 'mentor',
            'is_active' => true,
        ]);
        $mentor = Mentor::create([
            'user_id' => $this->mentorUser->id,
            'perusahaan_id' => $this->company->id,
            'jabatan' => 'Engineering Lead',
        ]);

        $this->otherMentorUser = User::create([
            'name' => 'Mentor B',
            'email' => 'mentorb@test.com',
            'password' => bcrypt('password'),
            'role' => 'mentor',
            'is_active' => true,
        ]);
        $otherMentor = Mentor::create([
            'user_id' => $this->otherMentorUser->id,
            'perusahaan_id' => $this->otherCompany->id,
            'jabatan' => 'IT Lead',
        ]);

        $this->teacherUser = User::create([
            'name' => 'Teacher A',
            'email' => 'teachera@test.com',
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
            'name' => 'Teacher B',
            'email' => 'teacherb@test.com',
            'password' => bcrypt('password'),
            'role' => 'guru',
            'is_active' => true,
        ]);
        Guru::create([
            'user_id' => $this->otherTeacherUser->id,
            'sekolah_id' => $otherSekolah->id,
            'nip' => '198001012005011002',
            'bidang_keahlian' => 'TKJ',
        ]);

        $this->studentUser = User::create([
            'name' => 'Student A',
            'email' => 'studenta@test.com',
            'password' => bcrypt('password'),
            'role' => 'siswa',
            'is_active' => true,
        ]);
        $siswaA = Siswa::create([
            'user_id' => $this->studentUser->id,
            'sekolah_id' => $sekolah->id,
            'nis' => '10001',
            'jurusan' => 'RPL',
        ]);

        $this->otherStudentUser = User::create([
            'name' => 'Student B',
            'email' => 'studentb@test.com',
            'password' => bcrypt('password'),
            'role' => 'siswa',
            'is_active' => true,
        ]);
        $siswaB = Siswa::create([
            'user_id' => $this->otherStudentUser->id,
            'sekolah_id' => $otherSekolah->id,
            'nis' => '20001',
            'jurusan' => 'TKJ',
        ]);

        $this->period = PklPeriod::create([
            'sekolah_id' => $sekolah->id,
            'name' => 'PKL 2026 School 1',
            'start_date' => now()->subMonth()->format('Y-m-d'),
            'end_date' => now()->addMonths(2)->format('Y-m-d'),
            'status' => 'active',
        ]);

        $this->otherPeriod = PklPeriod::create([
            'sekolah_id' => $otherSekolah->id,
            'name' => 'PKL 2026 School 2',
            'start_date' => now()->subMonth()->format('Y-m-d'),
            'end_date' => now()->addMonths(2)->format('Y-m-d'),
            'status' => 'active',
        ]);

        $this->placement = Placement::create([
            'siswa_id' => $siswaA->id,
            'pkl_period_id' => $this->period->id,
            'perusahaan_id' => $this->company->id,
            'teacher_id' => $guru->id,
            'mentor_id' => $mentor->id,
            'start_date' => now()->subWeeks(2)->format('Y-m-d'),
            'status' => 'active',
        ]);

        $this->otherPlacement = Placement::create([
            'siswa_id' => $siswaB->id,
            'pkl_period_id' => $this->otherPeriod->id,
            'perusahaan_id' => $this->otherCompany->id,
            'teacher_id' => $guru->id,
            'mentor_id' => $otherMentor->id,
            'start_date' => now()->subWeeks(2)->format('Y-m-d'),
            'status' => 'active',
        ]);
    }

    public function test_student_can_create_project(): void
    {
        $res = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/projects', [
                'title' => 'Sistem Informasi PKL',
                'description' => 'Mengembangkan sistem informasi untuk manajemen PKL siswa.',
                'started_at' => now()->format('Y-m-d'),
            ]);

        $res->assertStatus(201)
            ->assertJsonPath('data.title', 'Sistem Informasi PKL')
            ->assertJsonPath('data.status', 'planning')
            ->assertJsonPath('data.placement_id', $this->placement->id);

        $this->assertDatabaseHas('projects', [
            'placement_id' => $this->placement->id,
            'title' => 'Sistem Informasi PKL',
            'status' => 'planning',
        ]);
    }

    public function test_student_can_create_project_update_with_evidence(): void
    {
        $project = Project::create([
            'placement_id' => $this->placement->id,
            'title' => 'Sistem Informasi PKL',
            'description' => 'Project description.',
            'status' => 'planning',
            'created_by' => $this->studentUser->id,
        ]);

        $evidence = UploadedFile::fake()->create('progress.pdf', 120, 'application/pdf');
        $res = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson("/api/student/projects/{$project->id}/updates", [
                'date' => now()->format('Y-m-d'),
                'progress_percent' => 25,
                'note' => 'Tahap analisis selesai.',
                'evidence' => $evidence,
            ]);

        $res->assertStatus(201)
            ->assertJsonPath('data.progress_percent', 25)
            ->assertJsonPath('data.note', 'Tahap analisis selesai.')
            ->assertJsonPath('data.status', 'submitted');

        $this->assertDatabaseHas('project_updates', [
            'project_id' => $project->id,
            'progress_percent' => 25,
            'status' => 'submitted',
        ]);

        $this->assertDatabaseCount('attachments', 1);
    }

    public function test_student_cannot_add_update_to_archived_project(): void
    {
        $project = Project::create([
            'placement_id' => $this->placement->id,
            'title' => 'Archived Project',
            'status' => 'archived',
            'created_by' => $this->studentUser->id,
        ]);

        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson("/api/student/projects/{$project->id}/updates", [
                'date' => now()->format('Y-m-d'),
                'progress_percent' => 50,
                'note' => 'Update on archived project.',
            ])
            ->assertStatus(409);
    }

    public function test_student_can_view_own_project(): void
    {
        $project = Project::create([
            'placement_id' => $this->placement->id,
            'title' => 'Viewable Project',
            'status' => 'active',
            'created_by' => $this->studentUser->id,
        ]);

        $res = $this->actingAs($this->studentUser, 'sanctum')
            ->getJson("/api/student/projects/{$project->id}");

        $res->assertStatus(200)
            ->assertJsonPath('data.id', $project->id)
            ->assertJsonPath('data.title', 'Viewable Project');
    }

    public function test_student_cannot_view_other_student_project(): void
    {
        $otherProject = Project::create([
            'placement_id' => $this->otherPlacement->id,
            'title' => 'Other Student Project',
            'status' => 'active',
            'created_by' => $this->otherStudentUser->id,
        ]);

        $this->actingAs($this->studentUser, 'sanctum')
            ->getJson("/api/student/projects/{$otherProject->id}")
            ->assertStatus(403);
    }

    public function test_student_cannot_update_archived_project(): void
    {
        $project = Project::create([
            'placement_id' => $this->placement->id,
            'title' => 'Archived',
            'status' => 'archived',
            'created_by' => $this->studentUser->id,
        ]);

        $this->actingAs($this->studentUser, 'sanctum')
            ->patchJson("/api/student/projects/{$project->id}", [
                'title' => 'Modified Title',
            ])
            ->assertStatus(409);
    }

    public function test_mentor_can_view_projects_scoped_to_company(): void
    {
        $projectA = Project::create([
            'placement_id' => $this->placement->id,
            'title' => 'Project A',
            'status' => 'active',
            'created_by' => $this->studentUser->id,
        ]);

        $projectB = Project::create([
            'placement_id' => $this->otherPlacement->id,
            'title' => 'Project B',
            'status' => 'active',
            'created_by' => $this->otherStudentUser->id,
        ]);

        // Mentor A sees only Company A's project
        $res = $this->actingAs($this->mentorUser, 'sanctum')
            ->getJson('/api/mentor/projects');

        $res->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $projectA->id);

        // Mentor B sees only Company B's project
        $this->actingAs($this->otherMentorUser, 'sanctum')
            ->getJson('/api/mentor/projects')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $projectB->id);
    }

    public function test_mentor_cannot_view_other_company_project(): void
    {
        $project = Project::create([
            'placement_id' => $this->otherPlacement->id,
            'title' => 'Other Company Project',
            'status' => 'active',
            'created_by' => $this->otherStudentUser->id,
        ]);

        $this->actingAs($this->mentorUser, 'sanctum')
            ->getJson("/api/mentor/projects/{$project->id}")
            ->assertStatus(403);
    }

    public function test_teacher_can_view_projects_scoped_to_assignments(): void
    {
        $projectA = Project::create([
            'placement_id' => $this->placement->id,
            'title' => 'Project A',
            'status' => 'active',
            'created_by' => $this->studentUser->id,
        ]);

        $projectB = Project::create([
            'placement_id' => $this->otherPlacement->id,
            'title' => 'Project B',
            'status' => 'active',
            'created_by' => $this->otherStudentUser->id,
        ]);

        // Both placements have the same teacher ($guru), so teacher A sees both
        $res = $this->actingAs($this->teacherUser, 'sanctum')
            ->getJson('/api/teacher/projects');

        $res->assertStatus(200)
            ->assertJsonCount(2, 'data');

        // Other teacher cannot see projects from different school
        $this->actingAs($this->otherTeacherUser, 'sanctum')
            ->getJson('/api/teacher/projects')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');
    }

    public function test_teacher_cannot_view_unassigned_project(): void
    {
        // Create a separate user and guru for a different teacher
        $otherGuruUser = User::create([
            'name' => 'Other Guru',
            'email' => 'other.guru@test.com',
            'password' => bcrypt('password'),
            'role' => 'guru',
            'is_active' => true,
        ]);
        $otherGuru = Guru::create([
            'user_id' => $otherGuruUser->id,
            'sekolah_id' => $this->placement->pklPeriod->sekolah_id,
            'nip' => '198001012005011003',
            'bidang_keahlian' => 'TKJ',
        ]);

        $unassignedPlacement = Placement::create([
            'siswa_id' => $this->placement->siswa_id,
            'pkl_period_id' => $this->placement->pkl_period_id,
            'perusahaan_id' => $this->placement->perusahaan_id,
            'teacher_id' => $otherGuru->id,
            'mentor_id' => $this->placement->mentor_id,
            'start_date' => now()->format('Y-m-d'),
            'status' => 'active',
        ]);

        $project = Project::create([
            'placement_id' => $unassignedPlacement->id,
            'title' => 'Unassigned Teacher Project',
            'status' => 'active',
            'created_by' => $this->studentUser->id,
        ]);

        $this->actingAs($this->teacherUser, 'sanctum')
            ->getJson("/api/teacher/projects/{$project->id}")
            ->assertStatus(403);
    }

    public function test_admin_can_view_school_scoped_projects(): void
    {
        $projectA = Project::create([
            'placement_id' => $this->placement->id,
            'title' => 'Project A',
            'status' => 'active',
            'created_by' => $this->studentUser->id,
        ]);

        // Another project on school 1 (same period, same siswa, different company)
        $school2Placement = Placement::create([
            'siswa_id' => $this->placement->siswa_id,
            'pkl_period_id' => $this->period->id,
            'perusahaan_id' => $this->otherCompany->id,
            'teacher_id' => $this->placement->teacher_id,
            'mentor_id' => $this->placement->mentor_id,
            'start_date' => now()->format('Y-m-d'),
            'status' => 'active',
        ]);
        $projectC = Project::create([
            'placement_id' => $school2Placement->id,
            'title' => 'Project C',
            'status' => 'active',
            'created_by' => $this->studentUser->id,
        ]);

        $res = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/admin/projects');

        $res->assertStatus(200)
            ->assertJsonCount(2, 'data');

        // Other admin cannot see School 1 projects
        $this->actingAs($this->otherAdminUser, 'sanctum')
            ->getJson('/api/admin/projects')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');
    }

    public function test_admin_cannot_view_other_school_project(): void
    {
        $project = Project::create([
            'placement_id' => $this->otherPlacement->id,
            'title' => 'Other School Project',
            'status' => 'active',
            'created_by' => $this->otherStudentUser->id,
        ]);

        $this->actingAs($this->adminUser, 'sanctum')
            ->getJson("/api/admin/projects/{$project->id}")
            ->assertStatus(404);
    }

    public function test_private_file_access_for_project_update_evidence(): void
    {
        $project = Project::create([
            'placement_id' => $this->placement->id,
            'title' => 'Evidence Project',
            'status' => 'active',
            'created_by' => $this->studentUser->id,
        ]);

        $update = ProjectUpdate::create([
            'project_id' => $project->id,
            'author_id' => $this->studentUser->id,
            'date' => now()->format('Y-m-d'),
            'progress_percent' => 50,
            'note' => 'Progress with evidence.',
            'status' => 'submitted',
        ]);

        $service = app(AttachmentService::class);
        $evidence = UploadedFile::fake()->create('evidence.pdf', 100, 'application/pdf');
        $attachment = $service->store(
            $evidence,
            $this->studentUser->id,
            ProjectUpdate::class,
            $update->id
        );

        // Owner student can access
        $this->actingAs($this->studentUser, 'sanctum')
            ->get("/api/files/{$attachment->id}")
            ->assertStatus(200);

        // Assigned mentor can access
        $this->actingAs($this->mentorUser, 'sanctum')
            ->get("/api/files/{$attachment->id}")
            ->assertStatus(200);

        // Assigned teacher can access
        $this->actingAs($this->teacherUser, 'sanctum')
            ->get("/api/files/{$attachment->id}")
            ->assertStatus(200);

        // Unrelated student cannot access (anti-IDOR)
        $this->actingAs($this->otherStudentUser, 'sanctum')
            ->getJson("/api/files/{$attachment->id}")
            ->assertStatus(404);
    }
}
