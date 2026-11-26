<?php

namespace Database\Factories;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class AuditLogFactory extends Factory
{
    protected $model = AuditLog::class;

    public function definition(): array
    {
        return [
            'actor_id' => User::factory(),
            'action' => $this->faker->word,
            'entity_type' => $this->faker->word,
            'entity_id' => $this->faker->numberBetween(1, 1000),
            'reason' => $this->faker->sentence,
            'request_id' => $this->faker->uuid,
            'before' => json_encode([]),
            'after' => json_encode(['updated' => true]),
        ];
    }
}
