<?php

namespace App\Http\Requests;

use Illuminate\Validation\Validator;

class SubmitIndustryScoresRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'tp1' => ['sometimes', 'array'],
            'tp1.score' => ['required_with:tp1', 'integer', 'min:0', 'max:100'],
            'tp1.comment' => ['nullable', 'string', 'max:1000'],
            'tp2' => ['sometimes', 'array'],
            'tp2.score' => ['required_with:tp2', 'integer', 'min:0', 'max:100'],
            'tp2.comment' => ['nullable', 'string', 'max:1000'],
            'tp3' => ['sometimes', 'array'],
            'tp3.score' => ['required_with:tp3', 'integer', 'min:0', 'max:100'],
            'tp3.comment' => ['nullable', 'string', 'max:1000'],
            'tp4' => ['sometimes', 'array'],
            'tp4.score' => ['required_with:tp4', 'integer', 'min:0', 'max:100'],
            'tp4.comment' => ['nullable', 'string', 'max:1000'],
            'technical' => ['sometimes', 'array'],
            'technical.score' => ['required_with:technical', 'integer', 'min:0', 'max:100'],
            'technical.comment' => ['nullable', 'string', 'max:1000'],
            'attitude' => ['sometimes', 'array'],
            'attitude.score' => ['required_with:attitude', 'integer', 'min:0', 'max:100'],
            'attitude.comment' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $keys = ['tp1', 'tp2', 'tp3', 'tp4', 'technical', 'attitude'];
                $hasAny = false;
                foreach ($keys as $k) {
                    if ($this->has($k)) {
                        $hasAny = true;
                        break;
                    }
                }
                if (!$hasAny) {
                    $validator->errors()->add('scores', 'Minimal satu nilai Tujuan Pembelajaran wajib diisi.');
                }
            },
        ];
    }
}
