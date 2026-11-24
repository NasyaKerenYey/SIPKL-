<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class StorePlacementRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'siswa_id' => [
                'required',
                'exists:siswas,id',
                Rule::unique('placements')->where(function ($query) {
                    return $query->where('status', 'active');
                }),
            ],
            'pkl_period_id' => ['required', 'exists:pkl_periods,id'],
            'perusahaan_id' => ['required', 'exists:perusahaans,id'],
            'teacher_id' => ['nullable', 'exists:gurus,id'],
            'mentor_id' => ['nullable', 'exists:mentors,id'],
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ];
    }

    public function messages(): array
    {
        return [
            'siswa_id.unique' => 'Siswa sudah memiliki penempatan aktif.',
        ];
    }
}
