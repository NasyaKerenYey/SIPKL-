<?php

namespace Tests\Feature;

use App\Models\AttendanceDay;
use App\Models\Mentor;
use App\Models\Perusahaan;
use App\Models\PklPeriod;
use App\Models\Placement;
use App\Models\Sekolah;
use App\Models\Siswa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AttendanceIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $studentUser;
    private User $mentorUser;
    private Siswa $siswa;
    private Mentor $mentor;
    private Placement $placement;
    private Perusahaan $company;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');

        $sekolah = Sekolah::create([
            'nama' => 'SMK Test',
            'npsn' => '12345678',
            'jenjang' => 'SMK',
            'alamat' => 'Jl Test',
        ]);

        $this->company = Perusahaan::create([
            'nama' => 'PT Test',
            'bidang_usaha' => 'IT',
            'alamat' => 'Jl Company',
            'latitude' => -6.200000,
            'longitude' => 106.816666,
            'radius_absensi' => 100,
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
            'perusahaan_id' => $this->company->id,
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
            'perusahaan_id' => $this->company->id,
            'teacher_id' => $teacher,
            'mentor_id' => $this->mentor->id,
            'start_date' => now()->subWeek(),
            'status' => 'active',
        ]);

        $schedule = DB::table('company_work_schedules')->insertGetId([
            'perusahaan_id' => $this->company->id,
            'effective_from' => now()->subMonth()->format('Y-m-d'),
            'mode' => 'wfo',
            'timezone' => 'Asia/Jakarta',
            'grace_minutes' => 15,
            'radius' => 100,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('company_schedule_days')->insert([
            'perusahaan_schedule_id' => $schedule,
            'day_of_week' => now()->dayOfWeek,
            'is_workday' => true,
            'start_time' => '08:00:00',
            'end_time' => '17:00:00',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_student_can_check_in(): void
    {
        $today = now()->format('Y-m-d');
        $photo = UploadedFile::fake()->image('checkin.jpg');

        $response = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/attendance/check-in', [
                'latitude' => -6.200050,
                'longitude' => 106.816700,
                'photo' => $photo,
            ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'message',
                'data' => [
                    'id',
                    'placement_id',
                    'local_date',
                    'check_in',
                    'checkout_status',
                ],
            ]);

        $this->assertDatabaseCount('attendance_days', 1);
        
        $attendance = AttendanceDay::where('placement_id', $this->placement->id)->first();
        $this->assertEquals($today, $attendance->local_date->format('Y-m-d'));

        $this->assertDatabaseHas('attachments', [
            'uploader_id' => $this->studentUser->id,
        ]);
    }

    public function test_student_cannot_check_in_twice_same_day(): void
    {
        AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->format('Y-m-d'),
            'check_in_at' => now(),
            'check_in_lat' => -6.200000,
            'check_in_lng' => 106.816666,
            'check_in_distance' => 50,
            'check_in_status' => 'on_time',
            'checkout_status' => 'pending',
            'daily_status' => 'present',
        ]);

        $photo = UploadedFile::fake()->image('checkin.jpg');

        $response = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson('/api/student/attendance/check-in', [
                'latitude' => -6.200050,
                'longitude' => 106.816700,
                'photo' => $photo,
            ]);

        $response->assertStatus(409)
            ->assertJson(['message' => 'Already checked in today']);
    }

    public function test_student_can_check_out(): void
    {
        $attendance = AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->format('Y-m-d'),
            'check_in_at' => now()->subHours(8),
            'check_in_lat' => -6.200000,
            'check_in_lng' => 106.816666,
            'check_in_distance' => 50,
            'check_in_status' => 'on_time',
            'checkout_status' => 'pending',
            'daily_status' => 'present',
        ]);

        $photo = UploadedFile::fake()->image('checkout.jpg');

        $response = $this->actingAs($this->studentUser, 'sanctum')
            ->postJson("/api/student/attendance/{$attendance->id}/check-out", [
                'latitude' => -6.200050,
                'longitude' => 106.816700,
                'photo' => $photo,
            ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'data' => [
                    'check_out',
                    'checkout_status',
                ],
            ]);

        $this->assertDatabaseHas('attendance_days', [
            'id' => $attendance->id,
        ]);

        $attendance->refresh();
        $this->assertNotNull($attendance->check_out_at);
    }

    public function test_mentor_can_view_assigned_students_attendance(): void
    {
        AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->format('Y-m-d'),
            'check_in_at' => now(),
            'check_in_lat' => -6.200000,
            'check_in_lng' => 106.816666,
            'check_in_distance' => 50,
            'check_in_status' => 'on_time',
            'checkout_status' => 'pending',
            'daily_status' => 'present',
        ]);

        $response = $this->actingAs($this->mentorUser, 'sanctum')
            ->getJson('/api/mentor/attendance');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'placement_id',
                        'local_date',
                        'check_in',
                    ],
                ],
            ]);
    }

    public function test_mentor_can_validate_attendance(): void
    {
        $attendance = AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->format('Y-m-d'),
            'check_in_at' => now(),
            'check_in_lat' => -6.200000,
            'check_in_lng' => 106.816666,
            'check_in_distance' => 150,
            'check_in_status' => 'on_time',
            'checkout_status' => 'pending',
            'daily_status' => 'present',
            'review_status' => 'pending',
        ]);

        $response = $this->actingAs($this->mentorUser, 'sanctum')
            ->patchJson("/api/mentor/attendance/{$attendance->id}/validate", [
                'decision' => 'validated',
                'note' => 'Lokasi valid',
            ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('attendance_days', [
            'id' => $attendance->id,
            'review_status' => 'validated',
            'mentor_note' => 'Lokasi valid',
        ]);
    }

    public function test_mentor_can_correct_attendance(): void
    {
        $attendance = AttendanceDay::create([
            'placement_id' => $this->placement->id,
            'local_date' => now()->format('Y-m-d'),
            'check_in_at' => now(),
            'check_in_lat' => -6.200000,
            'check_in_lng' => 106.816666,
            'check_in_distance' => 50,
            'check_in_status' => 'late',
            'checkout_status' => 'pending',
            'daily_status' => 'present',
        ]);

        $response = $this->actingAs($this->mentorUser, 'sanctum')
            ->patchJson("/api/mentor/attendance/{$attendance->id}/correct", [
                'check_in_status' => 'on_time',
                'reason' => 'Koreksi: siswa sudah ijin terlambat',
            ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('attendance_days', [
            'id' => $attendance->id,
            'check_in_status' => 'on_time',
            'review_status' => 'corrected',
        ]);
    }
}
