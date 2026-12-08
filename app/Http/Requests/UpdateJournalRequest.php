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
            'description.min' => 'Uraian kegiatan jurnal minimal 50 karakter.',
            'description.max' => 'Uraian kegiatan jurnal maksimal 5000 karakter.',
        ];
    }
}
