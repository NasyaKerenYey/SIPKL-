<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_days', function (Blueprint $table) {
            $table->id();
            $table->foreignId('placement_id')->constrained()->cascadeOnDelete();
            $table->date('local_date');
            $table->timestamp('check_in_at')->nullable();
            $table->decimal('check_in_lat', 10, 7)->nullable();
            $table->decimal('check_in_lng', 10, 7)->nullable();
            $table->unsignedInteger('check_in_distance')->nullable();
            $table->enum('check_in_status', ['on_time', 'late'])->nullable();
            $table->timestamp('check_out_at')->nullable();
            $table->decimal('check_out_lat', 10, 7)->nullable();
            $table->decimal('check_out_lng', 10, 7)->nullable();
            $table->unsignedInteger('check_out_distance')->nullable();
            $table->enum('checkout_status', ['on_time', 'late_attend', 'pending', 'missed'])->nullable();
            $table->enum('daily_status', ['present', 'leave', 'absent', 'holiday'])->nullable();
            $table->enum('review_status', ['pending', 'validated', 'corrected'])->default('pending');
            $table->text('mentor_note')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('corrected_at')->nullable();
            $table->foreignId('evidence_id')->nullable()->constrained('attachments')->nullOnDelete();
            $table->timestamps();
            
            $table->unique(['placement_id', 'local_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_days');
    }
};
