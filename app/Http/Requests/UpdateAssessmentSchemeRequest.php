<?php

namespace App\Http\Requests;

use Illuminate\Validation\Validator;

class UpdateAssessmentSchemeRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'weight_technical' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'weight_attitude' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'weight_academic' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'weight_report' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'max_score' => ['sometimes', 'integer', 'min:1', 'max:1000'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $scheme = $this->route('assessmentScheme');
                if (!$scheme) {
                    return;
                }

                $weightKeys = ['weight_technical', 'weight_attitude', 'weight_academic', 'weight_report'];
                $hasWeightChange = collect($weightKeys)->contains(fn ($key) => $this->has($key));

                if ($hasWeightChange) {
                    $sum = (int) $this->input('weight_technical', $scheme->weight_technical)
                        + (int) $this->input('weight_attitude', $scheme->weight_attitude)
                        + (int) $this->input('weight_academic', $scheme->weight_academic)
                        + (int) $this->input('weight_report', $scheme->weight_report);

                    if ($sum !== 100) {
                        $validator->errors()->add('weights', 'The sum of all assessment weights must equal 100.');
                    }
                }
            },
        ];
    }
}
