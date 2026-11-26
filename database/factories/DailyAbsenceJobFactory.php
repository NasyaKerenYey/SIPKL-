<?php

namespace Database\Factories;

use App\Models\DailyAbsenceJob;
use Illuminate\Database\Eloquent\Factories\Factory;

class DailyAbsenceJobFactory extends Factory
{
    protected $model = DailyAbsenceJob::class;

    public function definition(): array
    {
        return [
            'date' => $this->faker->date(),
            'status' => 'pending',
            'processed_count' => 0,
            'total_count' => 0,
            'error_message' => null,
            'processed_at' => null,
        ];
    }
}
