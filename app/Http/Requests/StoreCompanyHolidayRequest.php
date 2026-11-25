<?php

namespace App\Http\Requests;

use Illuminate\Validation\Validator;

class StoreCompanyHolidayRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'perusahaan_schedule_id' => ['nullable', 'integer', 'exists:company_work_schedules,id'],
            'date' => ['required', 'date'],
            'label' => ['required', 'string', 'max:255'],
            'is_full_day' => ['sometimes', 'boolean'],
            'start_time' => ['nullable', 'date_format:H:i'],
            'end_time' => ['nullable', 'date_format:H:i'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $isFullDay = $this->has('is_full_day')
                    ? filter_var($this->input('is_full_day'), FILTER_VALIDATE_BOOLEAN)
                    : true;

                if (!$isFullDay) {
                    if (!$this->filled('start_time')) {
                        $validator->errors()->add('start_time', 'Start time is required for partial-day holiday.');
                    }
                    if (!$this->filled('end_time')) {
                        $validator->errors()->add('end_time', 'End time is required for partial-day holiday.');
                    }
                    if ($this->filled('start_time') && $this->filled('end_time') && $this->input('end_time') <= $this->input('start_time')) {
                        $validator->errors()->add('end_time', 'End time must be after start time.');
                    }
                }
            },
        ];
    }
}
