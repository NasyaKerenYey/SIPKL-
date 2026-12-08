<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('siswas', function (Blueprint $table) {
            $table->string('nis', 20)->nullable()->change();
            $table->string('jurusan')->nullable()->change();
        });

        Schema::table('perusahaans', function (Blueprint $table) {
            $table->text('alamat')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('siswas', function (Blueprint $table) {
            $table->string('nis', 20)->nullable(false)->change();
            $table->string('jurusan')->nullable(false)->change();
        });

        Schema::table('perusahaans', function (Blueprint $table) {
            $table->text('alamat')->nullable(false)->change();
        });
    }
};
