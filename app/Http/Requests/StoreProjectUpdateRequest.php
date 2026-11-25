<?php

namespace App\Http\Requests;

class StoreProjectUpdateRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'date' => ['required', 'date'],
            'progress_percent' => ['required', 'integer', 'between:0,100'],
            'note' => ['nullable', 'string', 'max:4000'],
            'evidence' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
        ];
    }
}
