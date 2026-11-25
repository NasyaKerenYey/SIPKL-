<?php

namespace App\Http\Requests;

class StoreProjectRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:4000'],
            'started_at' => ['nullable', 'date'],
        ];
    }
}
