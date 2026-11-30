<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('mentors', 'foto')) {
            Schema::table('mentors', function (Blueprint $table) {
                $table->longText('foto')->nullable()->after('no_telp');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('mentors', 'foto')) {
            Schema::table('mentors', function (Blueprint $table) {
                $table->dropColumn('foto');
            });
        }
    }
};
