<?php

namespace App\Http\Requests;

class CheckActivationTokenRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'token' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'token.required' => 'Token aktivasi wajib diisi',
        ];
    }
}
