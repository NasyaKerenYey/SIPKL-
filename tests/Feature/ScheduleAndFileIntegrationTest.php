<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\AttendanceDay;
use App\Models\CompanyHoliday;
use App\Models\Guru;
use App\Models\Mentor;
use App\Models\Perusahaan;
use App\Models\PklPeriod;
use App\Models\Placement;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use App\Services\AttachmentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ScheduleAndFileIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private User $mentorUserA;
    private User $mentorUserB;
    private User $teacherUser;
    private User $studentUserA;
    private User $studentUserB;
    private Perusahaan $companyA;
    private Perusahaan $companyB;
    private Placement $placementA;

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
            'jabatan' => 'Admin PKL',
        ]);

        $this->companyA = Perusahaan::create([
            'nama' => 'PT Alpha Tech',
            'bidang_usaha' => 'Software',
            'alamat' => 'Jl. Alpha No. 1',
            'latitude' => -6.200000,
            'longitude' => 106.816666,
            'radius_absensi' => 100,
            'is_active' => true,
        ]);

        $this->companyB = Perusahaan::create([
            'nama' => 'PT Beta Corp',
            'bidang_usaha' => 'Network',
            'alamat' => 'Jl. Beta No. 2',
            'radius_absensi' => 100,
            'is_active' => true,
        ]);

        $this->mentorUserA = User::create([
            'name' => 'Mentor A',
            'email' => 'mentora@test.com',
            'password' => bcrypt('password'),
            'role' => 'mentor',
            'is_active' => true,
        ]);
        $mentorA = Mentor::create([
            'user_id' => $this->mentorUserA->id,
            'perusahaan_id' => $this->companyA->id,
            'jabatan' => 'Lead',
        ]);

        $this->mentorUserB = User::create([
            'name' => 'Mentor B',
            'email' => 'mentorb@test.com',
            'password' => bcrypt('password'),
            'role' => 'mentor',
            'is_active' => true,
        ]);
        Mentor::create([
            'user_id' => $this->mentorUserB->id,
            'perusahaan_id' => $this->companyB->id,
            'jabatan' => 'Lead',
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

        $this->studentUserA = User::create([
            'name' => 'Student A',
            'email' => 'studenta@test.com',
            'password' => bcrypt('password'),
            'role' => 'siswa',
            'is_active' => true,
        ]);
        $siswaA = Siswa::create([
            'user_id' => $this->studentUserA->id,
            'sekolah_id' => $sekolah->id,
            'nis' => '10001',
            'jurusan' => 'RPL',
        ]);

        $this->studentUserB = User::create([
            'name' => 'Student B',
            'email' => 'studentb@test.com',
            'password' => bcrypt('password'),
            'role' => 'siswa',
            'is_active' => true,
        ]);
        Siswa::create([
            'user_id' => $this->studentUserB->id,
            'sekolah_id' => $sekolah->id,
            'nis' => '10002',
            'jurusan' => 'RPL',
        ]);

        $period = PklPeriod::create([
            'sekolah_id' => $sekolah->id,
            'name' => 'PKL 2026',
            'start_date' => '2026-07-01',
            'end_date' => '2026-12-31',
            'status' => 'active',
        ]);

        $this->placementA = Placement::create([
            'siswa_id' => $siswaA->id,
            'pkl_period_id' => $period->id,
            'perusahaan_id' => $this->companyA->id,
            'teacher_id' => $guru->id,
            'mentor_id' => $mentorA->id,
            'start_date' => '2026-07-01',
            'status' => 'active',
        ]);
    }

    public function test_mentor_can_create_schedule_and_reject_invalid_timezone_or_overlap(): void
    {
        // Invalid timezone rejected
        $this->actingAs($this->mentorUserA, 'sanctum')
            ->postJson('/api/mentor/company/schedule', [
                'effective_from' => '2026-11-01',
                'effective_to' => '2026-11-30',
                'mode' => 'wfo',
                'timezone' => 'Mars/Olympus',
                'days' => [
                    ['day_of_week' => 1, 'is_workday' => true, 'start_time' => '08:00', 'end_time' => '17:00'],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['timezone']);

        // Valid schedule created
        $create = $this->actingAs($this->mentorUserA, 'sanctum')
            ->postJson('/api/mentor/company/schedule', [
                'effective_from' => '2026-11-01',
                'effective_to' => '2026-11-30',
                'mode' => 'hybrid',
                'timezone' => 'Asia/Jakarta',
                'grace_minutes' => 10,
                'radius' => 120,
                'days' => [
                    ['day_of_week' => 1, 'is_workday' => true, 'start_time' => '08:00', 'end_time' => '17:00'],
                    ['day_of_week' => 0, 'is_workday' => false],
                ],
            ]);

        $create->assertStatus(201)
            ->assertJsonPath('data.active_revision', 1)
            ->assertJsonPath('data.mode', 'hybrid')
            ->assertJsonCount(2, 'data.days');

        // Overlapping date range rejected with 422
        $this->actingAs($this->mentorUserA, 'sanctum')
            ->postJson('/api/mentor/company/schedule', [
                'effective_from' => '2026-11-15',
                'effective_to' => '2026-12-15',
                'mode' => 'wfo',
                'timezone' => 'Asia/Jakarta',
                'days' => [
                    ['day_of_week' => 1, 'is_workday' => true, 'start_time' => '08:00', 'end_time' => '17:00'],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['effective_from']);
    }

    public function test_schedule_with_recorded_attendance_blocks_retroactive_rule_change(): void
    {
        $create = $this->actingAs($this->mentorUserA, 'sanctum')
            ->postJson('/api/mentor/company/schedule', [
                'effective_from' => '2026-11-01',
                'mode' => 'wfo',
                'timezone' => 'Asia/Jakarta',
                'grace_minutes' => 15,
                'days' => [
                    ['day_of_week' => 1, 'is_workday' => true, 'start_time' => '08:00', 'end_time' => '17:00'],
                ],
            ]);

        $scheduleId = $create->json('data.id');

        AttendanceDay::create([
            'placement_id' => $this->placementA->id,
            'local_date' => '2026-11-10',
            'check_in_at' => '2026-11-10 08:05:00',
            'check_in_lat' => -6.2,
            'check_in_lng' => 106.816666,
            'check_in_distance' => 10,
            'check_in_status' => 'on_time',
            'checkout_status' => 'pending',
            'daily_status' => 'present',
        ]);

        // Retroactive rule edit blocked with 409
        $this->actingAs($this->mentorUserA, 'sanctum')
            ->patchJson('/api/mentor/company/schedule', [
                'schedule_id' => $scheduleId,
                'grace_minutes' => 30,
            ])
            ->assertStatus(409);

        // Closing effective_to on or after recorded attendance is allowed
        $this->actingAs($this->mentorUserA, 'sanctum')
            ->patchJson('/api/mentor/company/schedule', [
                'schedule_id' => $scheduleId,
                'effective_to' => '2026-11-20',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.effective_to', '2026-11-20');
    }

    public function test_mentor_holiday_management_and_cross_company_isolation(): void
    {
        $this->actingAs($this->mentorUserA, 'sanctum')
            ->postJson('/api/mentor/company/schedule', [
                'effective_from' => '2026-11-01',
                'mode' => 'wfo',
                'timezone' => 'Asia/Jakarta',
                'days' => [
                    ['day_of_week' => 1, 'is_workday' => true, 'start_time' => '08:00', 'end_time' => '17:00'],
                ],
            ])
            ->assertStatus(201);

        $holidayRes = $this->actingAs($this->mentorUserA, 'sanctum')
            ->postJson('/api/mentor/company/holidays', [
                'date' => '2026-11-28',
                'label' => 'Company Anniversary',
                'is_full_day' => true,
            ]);

        $holidayRes->assertStatus(201)
            ->assertJsonPath('data.date', '2026-11-28');

        $holidayId = $holidayRes->json('data.id');

        // Duplicate holiday on same date returns 409
        $this->actingAs($this->mentorUserA, 'sanctum')
            ->postJson('/api/mentor/company/holidays', [
                'date' => '2026-11-28',
                'label' => 'Duplicate',
            ])
            ->assertStatus(409);

        // Other company's mentor cannot delete Company A holiday (403)
        $this->actingAs($this->mentorUserB, 'sanctum')
            ->deleteJson("/api/mentor/company/holidays/{$holidayId}")
            ->assertStatus(403);

        // Owner mentor can delete holiday
        $this->actingAs($this->mentorUserA, 'sanctum')
            ->deleteJson("/api/mentor/company/holidays/{$holidayId}")
            ->assertStatus(200);

        $this->assertNull(CompanyHoliday::find($holidayId));
    }

    public function test_private_file_access_enforces_ownership_and_anti_idor(): void
    {
        $service = app(AttachmentService::class);

        $attendance = AttendanceDay::create([
            'placement_id' => $this->placementA->id,
            'local_date' => '2026-11-20',
            'check_in_at' => '2026-11-20 08:00:00',
            'check_in_lat' => -6.2,
            'check_in_lng' => 106.816666,
            'check_in_distance' => 10,
            'check_in_status' => 'on_time',
            'checkout_status' => 'pending',
            'daily_status' => 'present',
        ]);

        $photo = UploadedFile::fake()->image('selfie.jpg');
        $attachment = $service->store(
            $photo,
            $this->studentUserA->id,
            AttendanceDay::class,
            $attendance->id
        );

        // Unauthenticated -> 401
        $this->getJson("/api/files/{$attachment->id}")
            ->assertStatus(401);

        // Owner student -> 200
        $this->actingAs($this->studentUserA, 'sanctum')
            ->get("/api/files/{$attachment->id}")
            ->assertStatus(200)
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        // Assigned mentor -> 200
        $this->actingAs($this->mentorUserA, 'sanctum')
            ->get("/api/files/{$attachment->id}")
            ->assertStatus(200);

        // Assigned teacher -> 200
        $this->actingAs($this->teacherUser, 'sanctum')
            ->get("/api/files/{$attachment->id}")
            ->assertStatus(200);

        // School admin -> 200
        $this->actingAs($this->adminUser, 'sanctum')
            ->get("/api/files/{$attachment->id}")
            ->assertStatus(200);

        // Unrelated student -> 404 (anti-enumeration)
        $this->actingAs($this->studentUserB, 'sanctum')
            ->getJson("/api/files/{$attachment->id}")
            ->assertStatus(404);

        // Unrelated company mentor -> 404 (anti-enumeration)
        $this->actingAs($this->mentorUserB, 'sanctum')
            ->getJson("/api/files/{$attachment->id}")
            ->assertStatus(404);
    }
}
