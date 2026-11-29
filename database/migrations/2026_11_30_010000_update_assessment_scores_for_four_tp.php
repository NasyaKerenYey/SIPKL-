<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('assessment_scores', 'evaluator_role')) {
            Schema::table('assessment_scores', function (Blueprint $table) {
                $table->string('evaluator_role', 20)->default('mentor')->after('evaluator_id');
            });
        }

        // Buat index unik baru (assessment_id, category, evaluator_role) terlebih dahulu
        // agar foreign key assessment_id tetap memiliki index saat index lama dihapus
        $indexes = collect(DB::select("SHOW INDEX FROM assessment_scores"))->pluck('Key_name')->unique()->all();

        if (!in_array('assessment_scores_assessment_category_role_unique', $indexes, true)) {
            Schema::table('assessment_scores', function (Blueprint $table) {
                $table->unique(['assessment_id', 'category', 'evaluator_role'], 'assessment_scores_assessment_category_role_unique');
            });
        }

        if (in_array('assessment_scores_assessment_id_category_unique', $indexes, true)) {
            Schema::table('assessment_scores', function (Blueprint $table) {
                $table->dropUnique('assessment_scores_assessment_id_category_unique');
            });
        }

        // Ubah enum category menjadi VARCHAR(32) agar mendukung tp1..tp4
        DB::statement("ALTER TABLE assessment_scores MODIFY category VARCHAR(32) NOT NULL");
    }

    public function down(): void
    {
        $indexes = collect(DB::select("SHOW INDEX FROM assessment_scores"))->pluck('Key_name')->unique()->all();

        if (!in_array('assessment_scores_assessment_id_category_unique', $indexes, true)) {
            Schema::table('assessment_scores', function (Blueprint $table) {
                $table->unique(['assessment_id', 'category'], 'assessment_scores_assessment_id_category_unique');
            });
        }

        if (in_array('assessment_scores_assessment_category_role_unique', $indexes, true)) {
            Schema::table('assessment_scores', function (Blueprint $table) {
                $table->dropUnique('assessment_scores_assessment_category_role_unique');
            });
        }

        if (Schema::hasColumn('assessment_scores', 'evaluator_role')) {
            Schema::table('assessment_scores', function (Blueprint $table) {
                $table->dropColumn('evaluator_role');
            });
        }
    }
};
