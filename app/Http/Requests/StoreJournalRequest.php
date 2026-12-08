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
            'description.min' => 'Uraian kegiatan jurnal minimal 50 karakter.',
            'description.max' => 'Uraian kegiatan jurnal maksimal 5000 karakter.',
            'local_date.before_or_equal' => 'Tidak dapat mengisi jurnal untuk tanggal yang akan datang.',
        ];
    }
}
