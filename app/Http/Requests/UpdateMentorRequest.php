<?php

namespace App\Http\Requests;

class UpdateMentorRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'perusahaan_id' => ['sometimes', 'exists:perusahaans,id'],
            'nomor_surat_balasan' => ['sometimes', 'string', 'max:100'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
        ];
    }
}
