<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('assessment_scores', 'revision_count')) {
            Schema::table('assessment_scores', function (Blueprint $table) {
                $table->unsignedTinyInteger('revision_count')->default(0)->after('comment');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('assessment_scores', 'revision_count')) {
            Schema::table('assessment_scores', function (Blueprint $table) {
                $table->dropColumn('revision_count');
            });
        }
    }
};
