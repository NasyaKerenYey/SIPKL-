<?php

namespace App\Http\Requests;

class EmergencyFinalizeAssessmentRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'reason' => ['required', 'string', 'min:20', 'max:1000'],
            'evidence' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
            'scores' => ['sometimes', 'array'],
            'scores.tp1' => ['sometimes', 'array'],
            'scores.tp1.score' => ['required_with:scores.tp1', 'integer', 'min:0', 'max:100'],
            'scores.tp1.comment' => ['nullable', 'string', 'max:1000'],
            'scores.tp2' => ['sometimes', 'array'],
            'scores.tp2.score' => ['required_with:scores.tp2', 'integer', 'min:0', 'max:100'],
            'scores.tp2.comment' => ['nullable', 'string', 'max:1000'],
            'scores.tp3' => ['sometimes', 'array'],
            'scores.tp3.score' => ['required_with:scores.tp3', 'integer', 'min:0', 'max:100'],
            'scores.tp3.comment' => ['nullable', 'string', 'max:1000'],
            'scores.tp4' => ['sometimes', 'array'],
            'scores.tp4.score' => ['required_with:scores.tp4', 'integer', 'min:0', 'max:100'],
            'scores.tp4.comment' => ['nullable', 'string', 'max:1000'],
            'scores.technical' => ['sometimes', 'array'],
            'scores.technical.score' => ['required_with:scores.technical', 'integer', 'min:0', 'max:100'],
            'scores.technical.comment' => ['nullable', 'string', 'max:1000'],
            'scores.attitude' => ['sometimes', 'array'],
            'scores.attitude.score' => ['required_with:scores.attitude', 'integer', 'min:0', 'max:100'],
            'scores.attitude.comment' => ['nullable', 'string', 'max:1000'],
            'scores.academic' => ['prohibited'],
            'scores.report' => ['prohibited'],
        ];
    }
}
