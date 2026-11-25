<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('placements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('siswa_id')->constrained()->restrictOnDelete();
            $table->foreignId('pkl_period_id')->constrained()->restrictOnDelete();
            $table->foreignId('perusahaan_id')->constrained()->restrictOnDelete();
            $table->foreignId('teacher_id')->nullable()->constrained('gurus')->nullOnDelete();
            $table->foreignId('mentor_id')->nullable()->constrained('mentors')->nullOnDelete();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->enum('status', ['active', 'moved', 'terminated', 'completed'])->default('active');
            $table->text('reason')->nullable();
            $table->timestamps();
            
            $table->index(['siswa_id', 'status']);
            $table->index(['perusahaan_id', 'status']);
            $table->index(['pkl_period_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('placements');
    }
};
