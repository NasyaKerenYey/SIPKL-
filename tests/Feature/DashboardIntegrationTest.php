<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\AttendanceDay;
use App\Models\DailyJournal;
use App\Models\Guru;
use App\Models\LeaveRequest;
use App\Models\Mentor;
use App\Models\Perusahaan;
use App\Models\PklPeriod;
use App\Models\Placement;
use App\Models\Project;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private User $mentorUser;
    private User $teacherUser;
    private User $studentUser;
    private Perusahaan $company;
    private Placement $placement;

    protected function setUp(): void
    {
        parent::setUp();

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

        $this->company = Perusahaan::create([
            'nama' => 'PT Alpha Tech',
            'bidang_usaha' => 'Software',
            'alamat' => 'Jl. Alpha No. 1',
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

        $this->studentUser = User::create([
            'name' => 'Student A',
            'email' => 'studenta@test.com',
            'password' => bcrypt('password'),
            'role' => 'siswa',
            'is_active' => true,
        ]);
        $siswa = Siswa::create([
            'user_id' => $this->studentUser->id,
            'sekolah_id' => $sekolah->id,
            'nis' => '10001',
            'jurusan' => 'RPL',
        ]);

        $period = PklPeriod::create([
            'sekolah_id' => $sekolah->id,
            'name' => 'PKL 2026',
            'start_date' => now()->subMonth()->format('Y-m-d'),
            'end_date' => now()->addMonths(2)->format('Y-m-d'),
            'status' => 'active',
        ]);

        $this->placement = Placement::create([
            'siswa_id' => $siswa->id,
            'pkl_period_id' => $period->id,
            'perusahaan_id' => $this->company->id,
            'teacher_id' => $guru->id,
            'mentor_id' => $mentor->id,
            'start_date' => now()->subWeeks(2)->format('Y-m-d'),
            'status' => 'active',
        ]);

        // Create some attendance records
        AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDays(2)->format('Y-m-d'),
            'daily_status' => 'present',
            'check_in_status' => 'on_time',
            'checkout_status' => 'on_time',
            'review_status' => 'validated',
        ]);
        AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDay()->format('Y-m-d'),
            'daily_status' => 'absent',
            'check_in_status' => null,
            'checkout_status' => null,
            'review_status' => 'pending',
        ]);
        AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->format('Y-m-d'),
            'daily_status' => 'present',
            'check_in_status' => 'late',
            'checkout_status' => 'pending',
            'review_status' => 'pending',
        ]);

        // Create a leave request
        LeaveRequest::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->addDay()->format('Y-m-d'),
            'category' => 'sick',
            'reason' => 'Sakit',
            'status' => 'pending',
        ]);

        // Create a journal
        DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDay()->format('Y-m-d'),
            'description' => 'Test journal entry.',
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        // Create a project
        Project::create([
            'placement_id' => $this->placement->id,
            'title' => 'Test Project',
            'status' => 'active',
            'created_by' => $this->studentUser->id,
        ]);
    }

    public function test_student_dashboard_returns_own_aggregates(): void
    {
        $res = $this->actingAs($this->studentUser, 'sanctum')
            ->getJson('/api/student/dashboard');

        $res->assertStatus(200)
            ->assertJsonPath('data.placement_id', $this->placement->id)
            ->assertJsonPath('data.total_attendance', 3)
            ->assertJsonPath('data.present_count', 2)
            ->assertJsonPath('data.absent_count', 1)
            ->assertJsonPath('data.leave_count', 0)
            ->assertJsonPath('data.pending_leave_requests', 1)
            ->assertJsonPath('data.pending_journals', 1)
            ->assertJsonPath('data.total_projects', 1);
    }

    public function test_mentor_dashboard_returns_company_aggregates(): void
    {
        $res = $this->actingAs($this->mentorUser, 'sanctum')
            ->getJson('/api/mentor/dashboard');

        $res->assertStatus(200)
            ->assertJsonPath('data.total_placements', 1)
            ->assertJsonPath('data.active_placements', 1)
            ->assertJsonPath('data.total_attendance', 3)
            ->assertJsonPath('data.pending_leave_requests', 1)
            ->assertJsonPath('data.pending_journals', 1)
            ->assertJsonPath('data.total_projects', 1);
    }

    public function test_teacher_dashboard_returns_assigned_aggregates(): void
    {
        $res = $this->actingAs($this->teacherUser, 'sanctum')
            ->getJson('/api/teacher/dashboard');

        $res->assertStatus(200)
            ->assertJsonPath('data.total_placements', 1)
            ->assertJsonPath('data.active_placements', 1)
            ->assertJsonPath('data.total_attendance', 3)
            ->assertJsonPath('data.pending_journals', 1)
            ->assertJsonPath('data.total_projects', 1);
    }

    public function test_admin_dashboard_returns_school_aggregates(): void
    {
        $res = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/admin/dashboard');

        $res->assertStatus(200)
            ->assertJsonPath('data.total_placements', 1)
            ->assertJsonPath('data.active_placements', 1)
            ->assertJsonPath('data.total_attendance', 3)
            ->assertJsonPath('data.pending_leave_requests', 1)
            ->assertJsonPath('data.pending_journals', 1)
            ->assertJsonPath('data.total_projects', 1);
    }

    public function test_unauthenticated_dashboard_returns_401(): void
    {
        $this->getJson('/api/student/dashboard')->assertStatus(401);
        $this->getJson('/api/mentor/dashboard')->assertStatus(401);
        $this->getJson('/api/teacher/dashboard')->assertStatus(401);
        $this->getJson('/api/admin/dashboard')->assertStatus(401);
    }

    public function test_student_without_active_placement_returns_404(): void
    {
        // Create a student without placement
        $user = User::create([
            'name' => 'No Placement Student',
            'email' => 'noplacement@test.com',
            'password' => bcrypt('password'),
            'role' => 'siswa',
            'is_active' => true,
        ]);
        Siswa::create([
            'user_id' => $user->id,
            'sekolah_id' => $this->placement->pklPeriod->sekolah_id,
            'nis' => '99999',
            'jurusan' => 'RPL',
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/student/dashboard')
            ->assertStatus(404);
    }
}
