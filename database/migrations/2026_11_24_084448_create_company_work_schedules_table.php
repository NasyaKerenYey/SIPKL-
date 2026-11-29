<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('company_work_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('perusahaan_id')->constrained()->cascadeOnDelete();
            $table->date('effective_from');
            $table->date('effective_to')->nullable();
            $table->enum('mode', ['wfo', 'wfh', 'hybrid'])->default('wfo');
            $table->string('timezone')->default('Asia/Jakarta');
            $table->unsignedSmallInteger('grace_minutes')->default(15);
            $table->unsignedInteger('radius')->nullable();
            $table->unsignedSmallInteger('active_revision')->default(1);
            $table->timestamps();
            
            $table->index(
                ['perusahaan_id', 'effective_from', 'active_revision'],
                'cws_perusahaan_eff_active_idx'    
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('company_work_schedules');
    }
};
