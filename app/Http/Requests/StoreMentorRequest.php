<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;

class StoreMentorRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'exists:users,id', 'unique:mentors,user_id'],
            'perusahaan_id' => ['required', 'exists:perusahaans,id'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'no_telp' => ['nullable', 'string', 'max:20'],
        ];
    }
}
