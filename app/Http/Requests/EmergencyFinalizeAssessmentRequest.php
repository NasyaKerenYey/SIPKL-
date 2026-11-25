<?php

namespace App\Http\Requests;

class EmergencyFinalizeAssessmentRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
            'evidence' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
            'scores' => ['sometimes', 'array'],
            'scores.technical' => ['sometimes', 'array'],
            'scores.technical.score' => ['required_with:scores.technical', 'integer', 'min:0'],
            'scores.technical.comment' => ['nullable', 'string', 'max:1000'],
            'scores.attitude' => ['sometimes', 'array'],
            'scores.attitude.score' => ['required_with:scores.attitude', 'integer', 'min:0'],
            'scores.attitude.comment' => ['nullable', 'string', 'max:1000'],
            'scores.academic' => ['sometimes', 'array'],
            'scores.academic.score' => ['required_with:scores.academic', 'integer', 'min:0'],
            'scores.academic.comment' => ['nullable', 'string', 'max:1000'],
            'scores.report' => ['sometimes', 'array'],
            'scores.report.score' => ['required_with:scores.report', 'integer', 'min:0'],
            'scores.report.comment' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
