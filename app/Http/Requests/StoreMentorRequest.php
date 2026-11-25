<?php

namespace App\Http\Requests;

class StoreMentorRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'exists:users,id', 'unique:mentors,user_id'],
            'perusahaan_id' => ['required', 'exists:perusahaans,id'],
            'nomor_surat_balasan' => ['required', 'string', 'max:100'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
        ];
    }
}
