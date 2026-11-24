<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;

class UpdateMentorRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'perusahaan_id' => ['sometimes', 'exists:perusahaans,id'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'no_telp' => ['nullable', 'string', 'max:20'],
        ];
    }
}
