<?php

namespace App\Http\Requests;

use Illuminate\Validation\Validator;

class SubmitAcademicScoresRequest extends BaseFormRequest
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
            'academic' => ['sometimes', 'array'],
            'academic.score' => ['required_with:academic', 'integer', 'min:0', 'max:100'],
            'academic.comment' => ['nullable', 'string', 'max:1000'],
            'report' => ['sometimes', 'array'],
            'report.score' => ['required_with:report', 'integer', 'min:0', 'max:100'],
            'report.comment' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $keys = ['tp1', 'tp2', 'tp3', 'tp4', 'academic', 'report'];
                $hasAny = false;
                foreach ($keys as $k) {
                    if ($this->has($k)) {
                        $hasAny = true;
                        break;
                    }
                }
                if (!$hasAny) {
                    $validator->errors()->add('scores', 'Minimal satu nilai Tujuan Pembelajaran Guru wajib diisi.');
                }
            },
        ];
    }
}
