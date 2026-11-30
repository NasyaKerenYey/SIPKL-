<?php

namespace App\Http\Requests;

use Illuminate\Validation\Validator;

class StoreAssessmentSchemeRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'period_id' => ['required', 'integer', 'exists:pkl_periods,id'],
            'name' => ['required', 'string', 'max:255'],
            'weight_technical' => ['required', 'integer', 'min:0', 'max:100'],
            'weight_attitude' => ['required', 'integer', 'min:0', 'max:100'],
            'weight_academic' => ['required', 'integer', 'min:0', 'max:100'],
            'weight_report' => ['required', 'integer', 'min:0', 'max:100'],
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

                $sum = (int) $this->input('weight_technical')
                    + (int) $this->input('weight_attitude')
                    + (int) $this->input('weight_academic')
                    + (int) $this->input('weight_report');

                if ($sum !== 100) {
                    $validator->errors()->add('weights', 'The sum of all assessment weights must equal 100.');
                }
            },
        ];
    }
}
