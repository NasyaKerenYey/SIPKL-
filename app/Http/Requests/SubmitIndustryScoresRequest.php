<?php

namespace App\Http\Requests;

use Illuminate\Validation\Validator;

class SubmitIndustryScoresRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'technical' => ['sometimes', 'array'],
            'technical.score' => ['required_with:technical', 'integer', 'min:0'],
            'technical.comment' => ['nullable', 'string', 'max:1000'],
            'attitude' => ['sometimes', 'array'],
            'attitude.score' => ['required_with:attitude', 'integer', 'min:0'],
            'attitude.comment' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if (!$this->has('technical') && !$this->has('attitude')) {
                    $validator->errors()->add('scores', 'At least one industry score (technical or attitude) is required.');
                }
            },
        ];
    }
}
