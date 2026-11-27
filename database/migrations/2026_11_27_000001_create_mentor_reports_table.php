<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('mentor_reports')) {
            return;
        }

        Schema::create('mentor_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('placement_id')->constrained('placements')->cascadeOnDelete();
            $table->foreignId('mentor_id')->constrained('mentors')->cascadeOnDelete();
            $table->foreignId('teacher_id')->nullable()->constrained('gurus')->nullOnDelete();
            $table->string('jenis', 30)->default('Masalah'); // Masalah | Penghentian
            $table->text('uraian');
            $table->string('status', 40)->default('Baru'); // Baru | Perlu data tambahan | Menunggu admin | Disetujui admin | Ditolak admin | Selesai
            $table->text('permintaan_data')->nullable();
            $table->text('catatan_guru')->nullable();
            $table->string('rekomendasi_jenis', 40)->nullable();
            $table->text('rekomendasi_catatan')->nullable();
            $table->text('catatan_admin')->nullable();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('decided_at')->nullable();
            $table->json('timeline')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mentor_reports');
    }
};
