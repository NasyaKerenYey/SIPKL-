<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'must_change_password')) {
            Schema::table('users', function (Blueprint $table) {
                $table->boolean('must_change_password')->default(false)->after('is_active');
            });
        }

        if (!Schema::hasColumn('siswas', 'nisn')) {
            Schema::table('siswas', function (Blueprint $table) {
                $table->string('nisn', 10)->nullable()->unique()->after('nis');
            });
        }

        if (!Schema::hasColumn('siswas', 'kelas')) {
            Schema::table('siswas', function (Blueprint $table) {
                $table->string('kelas', 50)->nullable()->after('jurusan');
            });
        }

        DB::table('siswas')->whereNull('nisn')->get(['id', 'nis'])->each(function ($row) {
            if ($row->nis && strlen((string) $row->nis) === 10) {
                DB::table('siswas')->where('id', $row->id)->update(['nisn' => $row->nis]);
            }
        });

        if (!Schema::hasColumn('mentors', 'nomor_surat_balasan')) {
            Schema::table('mentors', function (Blueprint $table) {
                $table->string('nomor_surat_balasan', 100)->nullable()->after('perusahaan_id');
            });
        }

        if (!Schema::hasTable('audit_logs')) {
            Schema::create('audit_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('actor_name')->nullable();
                $table->string('actor_role', 30)->nullable();
                $table->string('action', 100)->index();
                $table->string('target_type', 100)->nullable()->index();
                $table->unsignedBigInteger('target_id')->nullable();
                $table->string('target_label')->nullable();
                $table->text('summary');
                $table->json('metadata')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->timestamps();

                $table->index(['created_at', 'action']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');

        if (Schema::hasColumn('mentors', 'nomor_surat_balasan')) {
            Schema::table('mentors', function (Blueprint $table) {
                $table->dropColumn('nomor_surat_balasan');
            });
        }

        if (Schema::hasColumn('siswas', 'kelas')) {
            Schema::table('siswas', function (Blueprint $table) {
                $table->dropColumn('kelas');
            });
        }

        if (Schema::hasColumn('siswas', 'nisn')) {
            Schema::table('siswas', function (Blueprint $table) {
                $table->dropUnique(['nisn']);
                $table->dropColumn('nisn');
            });
        }

        if (Schema::hasColumn('users', 'must_change_password')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('must_change_password');
            });
        }
    }
};
