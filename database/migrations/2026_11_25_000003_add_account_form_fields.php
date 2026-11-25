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
            $table->string('nisn', 10)->nullable()->unique()->after('nis');
            $table->string('kelas', 100)->nullable()->after('sekolah_id');
            $table->string('jurusan')->nullable()->change();
        });

        Schema::table('mentors', function (Blueprint $table) {
            $table->string('nomor_surat_balasan', 100)->nullable()->after('perusahaan_id');
        });
    }

    public function down(): void
    {
        Schema::table('mentors', function (Blueprint $table) {
            $table->dropColumn('nomor_surat_balasan');
        });

        Schema::table('siswas', function (Blueprint $table) {
            $table->dropUnique(['nisn']);
            $table->dropColumn(['nisn', 'kelas']);
            $table->string('nis', 20)->nullable(false)->change();
            $table->string('jurusan')->nullable(false)->change();
        });
    }
};
