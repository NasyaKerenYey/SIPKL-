<?php

namespace App\Http\Requests;

use Illuminate\Validation\Validator;

class SubmitAcademicScoresRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'academic' => ['sometimes', 'array'],
            'academic.score' => ['required_with:academic', 'integer', 'min:0'],
            'academic.comment' => ['nullable', 'string', 'max:1000'],
            'report' => ['sometimes', 'array'],
            'report.score' => ['required_with:report', 'integer', 'min:0'],
            'report.comment' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if (!$this->has('academic') && !$this->has('report')) {
                    $validator->errors()->add('scores', 'At least one academic score (academic or report) is required.');
                }
            },
        ];
    }
}
