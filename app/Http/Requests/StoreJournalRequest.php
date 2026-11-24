<?php

namespace App\Http\Requests;

class StoreJournalRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'local_date' => ['required', 'date', 'before_or_equal:today'],
            'description' => ['required', 'string', 'min:50', 'max:5000'],
        ];
    }

    public function messages(): array
    {
        return [
            'description.min' => 'Journal description must be at least 50 characters.',
            'description.max' => 'Journal description cannot exceed 5000 characters.',
            'local_date.before_or_equal' => 'Cannot create journal for future dates.',
        ];
    }
}
