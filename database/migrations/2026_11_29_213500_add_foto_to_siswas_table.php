<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $table = Schema::hasTable("siswas") ? "siswas" : (Schema::hasTable("siswa") ? "siswa" : null);
        if ($table && !Schema::hasColumn($table, "foto")) {
            Schema::table($table, function (Blueprint $t) {
                $t->longText("foto")->nullable()->after("alamat");
            });
        }
    }

    public function down(): void
    {
        $table = Schema::hasTable("siswas") ? "siswas" : (Schema::hasTable("siswa") ? "siswa" : null);
        if ($table && Schema::hasColumn($table, "foto")) {
            Schema::table($table, function (Blueprint $t) {
                $t->dropColumn("foto");
            });
        }
    }
};