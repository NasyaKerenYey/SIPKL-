<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

class UpdateGuruRequest extends BaseFormRequest
{
    public function rules(): array
    {
        $guruId = $this->route('guru');
        
        return [
            'nip' => ['nullable', 'string', 'max:20', Rule::unique('gurus')->ignore($guruId)],
            'nuptk' => ['nullable', 'string', 'max:20', Rule::unique('gurus')->ignore($guruId)],
            'sekolah_id' => ['sometimes', 'exists:sekolahs,id'],
            'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
            'alamat' => ['nullable', 'string'],
            'bidang_keahlian' => ['nullable', 'string', 'max:255'],
        ];
    }
}
