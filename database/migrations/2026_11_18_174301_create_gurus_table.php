<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('gurus', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained();
            $table->string('nip', 20)->nullable()->unique();
            $table->string('nuptk', 20)->nullable()->unique();
            $table->foreignId('sekolah_id')->constrained();
            $table->string('no_telp', 20)->nullable();
            $table->text('alamat')->nullable();
            $table->string('bidang_keahlian')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('gurus');
    }
};
