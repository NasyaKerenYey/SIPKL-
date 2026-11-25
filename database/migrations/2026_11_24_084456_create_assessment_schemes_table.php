<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessment_schemes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('period_id')->constrained('pkl_periods')->cascadeOnDelete();
            $table->string('name');
            $table->unsignedSmallInteger('version')->default(1);
            $table->unsignedTinyInteger('weight_technical')->default(40);
            $table->unsignedTinyInteger('weight_attitude')->default(20);
            $table->unsignedTinyInteger('weight_academic')->default(20);
            $table->unsignedTinyInteger('weight_report')->default(20);
            $table->unsignedSmallInteger('max_score')->default(100);
            $table->timestamps();
            
            $table->unique(['period_id', 'version']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessment_schemes');
    }
};
