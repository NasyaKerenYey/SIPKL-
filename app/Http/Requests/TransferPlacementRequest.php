<?php

namespace App\Http\Requests;

class TransferPlacementRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'new_perusahaan_id' => ['required', 'exists:perusahaans,id'],
            'new_mentor_id' => ['nullable', 'exists:mentors,id'],
            'new_teacher_id' => ['nullable', 'exists:gurus,id'],
            'transfer_date' => ['required', 'date'],
            'reason' => ['required', 'string', 'max:500'],
        ];
    }
}
