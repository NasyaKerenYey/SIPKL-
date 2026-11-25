<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_days', function (Blueprint $table) {
            $table->enum('daily_status', ['present', 'leave', 'pending_leave', 'absent', 'holiday'])
                ->nullable()
                ->change();
        });
    }

    public function down(): void
    {
        Schema::table('attendance_days', function (Blueprint $table) {
            $table->enum('daily_status', ['present', 'leave', 'absent', 'holiday'])
                ->nullable()
                ->change();
        });
    }
};
