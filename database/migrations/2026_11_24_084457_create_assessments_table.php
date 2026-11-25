<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('placement_id')->constrained()->cascadeOnDelete();
            $table->foreignId('scheme_id')->constrained('assessment_schemes')->restrictOnDelete();
            $table->enum('status', ['draft', 'scoring', 'finalized', 'released'])->default('draft');
            $table->unsignedSmallInteger('calculated_total')->nullable();
            $table->timestamp('finalized_at')->nullable();
            $table->foreignId('finalized_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            
            $table->unique(['placement_id', 'scheme_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessments');
    }
};
