<?php

namespace App\Http\Requests;

class UpdateJournalRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'description' => ['required', 'string', 'min:50', 'max:5000'],
        ];
    }

    public function messages(): array
    {
        return [
            'description.min' => 'Journal description must be at least 50 characters.',
            'description.max' => 'Journal description cannot exceed 5000 characters.',
        ];
    }
}
