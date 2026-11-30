<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\AttendanceDay;
use App\Models\CompanyScheduleDay;
use App\Models\CompanyWorkSchedule;
use App\Models\DailyJournal;
use App\Models\EarlyLeaveRequest;
use App\Models\Guru;
use App\Models\LeaveRequest;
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

class LeaveAndEarlyLeaveIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private User $otherAdminUser;
    private User $mentorUser;
    private User $otherMentorUser;
    private User $teacherUser;
    private User $studentUser;
    private User $otherStudentUser;
    private Perusahaan $company;
    private Placement $placement;
    private Placement $otherPlacement;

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

        $otherCompany = Perusahaan::create([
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
            'perusahaan_id' => $otherCompany->id,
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

        $period = PklPeriod::create([
            'sekolah_id' => $sekolah->id,
            'name' => 'PKL 2026',
            'start_date' => now()->subMonth()->format('Y-m-d'),
            'end_date' => now()->addMonths(2)->format('Y-m-d'),
            'status' => 'active',
        ]);

        $otherPeriod = PklPeriod::create([
            'sekolah_id' => $otherSekolah->id,
            'name' => 'PKL 2026 School 2',
            'start_date' => now()->subMonth()->format('Y-m-d'),
            'end_date' => now()->addMonths(2)->format('Y-m-d'),
            'status' => 'active',
        ]);

        $this->placement = Placement::create([
            'siswa_id' => $siswaA->id,
            'pkl_period_id' => $period->id,
            'perusahaan_id' => $this->company->id,
            'teacher_id' => $guru->id,
            'mentor_id' => $mentor->id,
            'start_date' => now()->subWeeks(2)->format('Y-m-d'),
            'status' => 'active',
        ]);

        $this->otherPlacement = Placement::create([
            'siswa_id' => $siswaB->id,
            'pkl_period_id' => $otherPeriod->id,
            'perusahaan_id' => $otherCompany->id,
            'teacher_id' => $guru->id,
            'mentor_id' => $otherMentor->id,
            'start_date' => now()->subWeeks(2)->format('Y-m-d'),
            'status' => 'active',
        ]);

        $schedule = CompanyWorkSchedule::create([
            'perusahaan_id' => $this->company->id,
            'effective_from' => now()->subMonth()->format('Y-m-d'),
            'mode' => 'wfo',
            'timezone' => 'Asia/Jakarta',
            'grace_minutes' => 15,
            'radius' => 100,
            'active_revision' => 1,
        ]);

        CompanyScheduleDay::create([
            'perusahaan_schedule_id' => $schedule->id,
            'day_of_week' => now()->dayOfWeek,
            'is_workday' => true,
            'start_time' => '08:00:00',
            'end_time' => '17:00:00',
        ]);
    }

    public function test_student_can_submit_leave_request_with_evidence_and_prevents_overlap(): void
    {
        $targetDate = now()->addDay()->format('Y-m-d');

        // Missing evidence -> 422
        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/leave-requests', [
                'local_date' => $targetDate,
                'category' => 'sick',
                'reason' => 'Demam tinggi perlu istirahat.',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['evidence']);

        // Valid single-day leave submission -> 201
        $evidence = UploadedFile::fake()->create('surat_dokter.pdf', 120, 'application/pdf');
        $res = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/leave-requests', [
                'local_date' => $targetDate,
                'category' => 'sick',
                'reason' => 'Demam tinggi dan harus istirahat sesuai saran dokter.',
                'evidence' => $evidence,
            ]);

        $res->assertStatus(201)
            ->assertJsonPath('data.local_date', $targetDate)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.category', 'sick');

        $attachmentId = $res->json('data.evidence_id');
        $this->assertNotNull($attachmentId);

        // Overlapping submission -> 422
        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/leave-requests', [
                'local_date' => $targetDate,
                'category' => 'permission',
                'reason' => 'Pengajuan ganda di tanggal yang sama.',
                'evidence' => UploadedFile::fake()->image('bukti.jpg'),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['local_date']);

        // Date outside placement -> 422
        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/leave-requests', [
                'local_date' => now()->subMonths(3)->format('Y-m-d'),
                'category' => 'permission',
                'reason' => 'Tanggal di luar periode penempatan.',
                'evidence' => UploadedFile::fake()->image('bukti2.jpg'),
            ])
            ->assertStatus(422);

        // Private file authorization for leave evidence
        $this->actingAs($this->studentUser, 'sanctum')
            ->get("/api/files/{$attachmentId}")
            ->assertStatus(200);

        $this->actingAs($this->mentorUser, 'sanctum')
            ->get("/api/files/{$attachmentId}")
            ->assertStatus(200);

        $this->actingAs($this->teacherUser, 'sanctum')
            ->get("/api/files/{$attachmentId}")
            ->assertStatus(200);

        $this->actingAs($this->otherStudentUser, 'sanctum')
            ->getJson("/api/files/{$attachmentId}")
            ->assertStatus(404);

        $this->actingAs($this->otherMentorUser, 'sanctum')
            ->getJson("/api/files/{$attachmentId}")
            ->assertStatus(404);
    }

    public function test_student_can_submit_date_range_leave_and_cancel_pending_request(): void
    {
        $start = now()->addDays(2)->format('Y-m-d');
        $end = now()->addDays(4)->format('Y-m-d');

        $res = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/leave-requests', [
                'start_date' => $start,
                'end_date' => $end,
                'category' => 'school_dispensation',
                'reason' => 'Mengikuti lomba LKS tingkat provinsi.',
                'evidence' => UploadedFile::fake()->create('dispensasi.pdf', 100, 'application/pdf'),
            ]);

        $res->assertStatus(201)
            ->assertJsonCount(3, 'data');

        $this->assertDatabaseCount('leave_requests', 3);
        $this->assertDatabaseCount('attachments', 1);

        $firstId = $res->json('data.0.id');
        $secondId = $res->json('data.1.id');
        $thirdId = $res->json('data.2.id');

        // Other student cannot view or cancel
        $this->actingAs($this->otherStudentUser, 'sanctum')
            ->getJson("/api/student/leave-requests/{$firstId}")
            ->assertStatus(403);

        $this->actingAs($this->otherStudentUser, 'sanctum')
            ->deleteJson("/api/student/leave-requests/{$firstId}")
            ->assertStatus(403);

        // Cancel one day in multi-day batch keeps shared attachment intact
        $this->actingAs($this->studentUser, 'sanctum')
            ->deleteJson("/api/student/leave-requests/{$firstId}")
            ->assertStatus(200);

        $this->assertDatabaseCount('leave_requests', 2);
        $this->assertDatabaseCount('attachments', 1);

        // Cancel remaining days deletes shared attachment
        $this->actingAs($this->studentUser, 'sanctum')
            ->deleteJson("/api/student/leave-requests/{$secondId}")
            ->assertStatus(200);
        $this->actingAs($this->studentUser, 'sanctum')
            ->deleteJson("/api/student/leave-requests/{$thirdId}")
            ->assertStatus(200);

        $this->assertDatabaseCount('leave_requests', 0);
        $this->assertDatabaseCount('attachments', 0);
    }

    public function test_mentor_can_approve_leave_and_reconcile_attendance_and_block_checkin(): void
    {
        $today = now()->format('Y-m-d');
        $evidence = UploadedFile::fake()->create('izin.pdf', 80, 'application/pdf');

        $createRes = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/leave-requests', [
                'local_date' => $today,
                'category' => 'permission',
                'reason' => 'Keperluan keluarga mendesak.',
                'evidence' => $evidence,
            ]);
        $createRes->assertStatus(201);
        $leaveId = $createRes->json('data.id');

        // Other mentor cannot decide -> 403
        $this->actingAs($this->otherMentorUser, 'sanctum')
            ->patchJson("/api/mentor/leave-requests/{$leaveId}/decision", [
                'decision' => 'approved',
                'decision_reason' => 'Unauthorized attempt',
            ])
            ->assertStatus(403);

        // Assigned mentor approves
        $decideRes = $this->actingAs($this->mentorUser, 'sanctum')
            ->patchJson("/api/mentor/leave-requests/{$leaveId}/decision", [
                'decision' => 'approved',
                'decision_reason' => 'Disetujui sesuai konfirmasi orang tua.',
            ]);

        $decideRes->assertStatus(200)
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.decision_by', $this->mentorUser->id);

        // AttendanceDay created with daily_status = leave
        $this->assertDatabaseHas('attendance_days', [
            'placement_id' => $this->placement->id,
            'daily_status' => 'leave',
            'review_status' => 'validated',
        ]);

        // Double decision -> 409
        $this->actingAs($this->mentorUser, 'sanctum')
            ->patchJson("/api/mentor/leave-requests/{$leaveId}/decision", [
                'decision' => 'rejected',
                'decision_reason' => 'Ubah keputusan',
            ])
            ->assertStatus(409);

        // Student cannot cancel after approval -> 409
        $this->actingAs($this->studentUser, 'sanctum')
            ->deleteJson("/api/student/leave-requests/{$leaveId}")
            ->assertStatus(409);

        // Student cannot check in on approved leave date -> 409
        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/attendance/check-in', [
                'latitude' => -6.200050,
                'longitude' => 106.816700,
                'photo' => UploadedFile::fake()->image('checkin.jpg'),
            ])
            ->assertStatus(409);
    }

    public function test_mentor_rejecting_pending_leave_reconciles_pending_leave_attendance_to_absent(): void
    {
        $yesterday = now()->subDay()->format('Y-m-d');

        $leave = LeaveRequest::create([
            'placement_id' => $this->placement->id,
            'local_date' => $yesterday,
            'category' => 'sick',
            'reason' => 'Sakit tanpa surat jelas',
            'status' => 'pending',
        ]);

        $attendance = AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => $yesterday,
            'daily_status' => 'pending_leave',
            'review_status' => 'pending',
        ]);

        $this->actingAs($this->mentorUser, 'sanctum')
            ->patchJson("/api/mentor/leave-requests/{$leave->id}/decision", [
                'decision' => 'rejected',
                'decision_reason' => 'Bukti izin tidak valid.',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'rejected');

        $attendance->refresh();
        $this->assertEquals('absent', $attendance->daily_status);
        $this->assertEquals('validated', $attendance->review_status);
    }

    public function test_early_leave_workflow_requires_checkin_mentor_approval_and_journal_before_checkout(): void
    {
        $today = now()->format('Y-m-d');

        // Attendance without check-in cannot request early leave (409)
        $absentDay = AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->subDay()->format('Y-m-d'),
            'daily_status' => 'absent',
        ]);

        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson("/api/student/attendance/{$absentDay->id}/early-leave", [
                'requested_time' => '14:00',
                'reason' => 'Ada urusan mendadak.',
            ])
            ->assertStatus(409);

        // Checked-in attendance day
        $attendance = AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => $today,
            'check_in_at' => now()->subHours(4),
            'check_in_lat' => -6.200000,
            'check_in_lng' => 106.816666,
            'check_in_distance' => 20,
            'check_in_status' => 'on_time',
            'checkout_status' => 'pending',
            'daily_status' => 'present',
        ]);

        // Requested time >= scheduled end time (17:00) -> 422
        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson("/api/student/attendance/{$attendance->id}/early-leave", [
                'requested_time' => '17:30',
                'reason' => 'Pulang setelah jam selesai.',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['requested_time']);

        // Valid early leave request -> 201
        $earlyRes = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson("/api/student/attendance/{$attendance->id}/early-leave", [
                'requested_time' => '14:00',
                'reason' => 'Kontrol kesehatan di puskesmas.',
            ]);

        $earlyRes->assertStatus(201)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.requested_time', '14:00');

        $earlyId = $earlyRes->json('data.id');

        // Duplicate early leave on same day -> 409
        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson("/api/student/attendance/{$attendance->id}/early-leave", [
                'requested_time' => '15:00',
                'reason' => 'Pengajuan ulang.',
            ])
            ->assertStatus(409);

        // Other mentor cannot decide -> 403
        $this->actingAs($this->otherMentorUser, 'sanctum')
            ->patchJson("/api/mentor/early-leave-requests/{$earlyId}/decision", [
                'decision' => 'approved',
                'decision_reason' => 'Unauthorized',
            ])
            ->assertStatus(403);

        // Assigned mentor approves early leave
        $this->actingAs($this->mentorUser, 'sanctum')
            ->patchJson("/api/mentor/early-leave-requests/{$earlyId}/decision", [
                'decision' => 'approved',
                'decision_reason' => 'Disetujui, pastikan isi jurnal harian sebelum pulang.',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.approved_by', $this->mentorUser->id);

        // Cannot cancel after decision -> 409
        $this->actingAs($this->studentUser, 'sanctum')
            ->deleteJson("/api/student/early-leave-requests/{$earlyId}")
            ->assertStatus(409);

        // Early checkout blocked with 409 if daily journal for that date does not exist yet
        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson("/api/student/attendance/{$attendance->id}/check-out", [
                'latitude' => -6.200050,
                'longitude' => 106.816700,
                'photo' => UploadedFile::fake()->image('checkout.jpg'),
            ])
            ->assertStatus(409)
            ->assertJson(['message' => 'Daily journal for this date is required before early check-out']);

        // Student submits daily journal for today
        DailyJournal::create([
            'placement_id' => $this->placement->id,
            'local_date' => $today,
            'description' => str_repeat('Menyelesaikan integrasi API modul izin sebelum pulang lebih awal. ', 3),
            'status' => 'pending',
            'submitted_at' => now(),
        ]);

        // Now early check-out succeeds with checkout_status = on_time
        $this->actingAs($this->studentUser, 'sanctum')
            ->postJson("/api/student/attendance/{$attendance->id}/check-out", [
                'latitude' => -6.200050,
                'longitude' => 106.816700,
                'photo' => UploadedFile::fake()->image('checkout.jpg'),
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.checkout_status', 'on_time');
    }

    public function test_admin_can_read_school_scoped_leave_and_early_leave_requests_with_anti_idor(): void
    {
        $leaveA = LeaveRequest::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->format('Y-m-d'),
            'category' => 'sick',
            'reason' => 'Demam',
            'status' => 'pending',
        ]);

        $leaveB = LeaveRequest::create([
            'placement_id' => $this->otherPlacement->id,
            'local_date' => now()->format('Y-m-d'),
            'category' => 'permission',
            'reason' => 'Izin sekolah lain',
            'status' => 'pending',
        ]);

        $earlyA = EarlyLeaveRequest::create([
            'placement_id' => $this->placement->id,
            'date' => now()->format('Y-m-d'),
            'requested_time' => '14:00',
            'reason' => 'Kontrol dokter',
            'status' => 'pending',
        ]);

        $earlyB = EarlyLeaveRequest::create([
            'placement_id' => $this->otherPlacement->id,
            'date' => now()->format('Y-m-d'),
            'requested_time' => '15:00',
            'reason' => 'Urusan lain',
            'status' => 'pending',
        ]);

        $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/admin/leave-requests')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $leaveA->id);

        $this->actingAs($this->adminUser, 'sanctum')
            ->getJson("/api/admin/leave-requests/{$leaveB->id}")
            ->assertStatus(404);

        $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/admin/early-leave-requests')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $earlyA->id);

        $this->actingAs($this->adminUser, 'sanctum')
            ->getJson("/api/admin/early-leave-requests/{$earlyB->id}")
            ->assertStatus(404);
    }
}
