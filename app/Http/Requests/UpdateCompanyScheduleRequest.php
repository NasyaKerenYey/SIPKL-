<?php

namespace App\Http\Requests;

use Illuminate\Validation\Validator;

class UpdateCompanyScheduleRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'schedule_id' => ['sometimes', 'integer', 'exists:company_work_schedules,id'],
            'effective_from' => ['sometimes', 'date'],
            'effective_to' => ['nullable', 'date'],
            'mode' => ['sometimes', 'in:wfo,wfh,hybrid'],
            'timezone' => ['sometimes', 'string', 'timezone:all'],
            'grace_minutes' => ['sometimes', 'integer', 'min:0', 'max:180'],
            'radius' => ['nullable', 'integer', 'min:10', 'max:10000'],
            'days' => ['sometimes', 'array', 'min:1', 'max:7'],
            'days.*.day_of_week' => ['required_with:days', 'integer', 'between:0,6', 'distinct'],
            'days.*.is_workday' => ['required_with:days', 'boolean'],
            'days.*.start_time' => ['nullable', 'date_format:H:i'],
            'days.*.end_time' => ['nullable', 'date_format:H:i'],
            'days.*.break_start' => ['nullable', 'date_format:H:i'],
            'days.*.break_end' => ['nullable', 'date_format:H:i'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                foreach ($this->input('days', []) as $index => $day) {
                    $isWorkday = filter_var($day['is_workday'] ?? false, FILTER_VALIDATE_BOOLEAN);

                    if ($isWorkday) {
                        if (empty($day['start_time'])) {
                            $validator->errors()->add("days.{$index}.start_time", 'Start time is required for workdays.');
                        }
                        if (empty($day['end_time'])) {
                            $validator->errors()->add("days.{$index}.end_time", 'End time is required for workdays.');
                        }
                        if (!empty($day['start_time']) && !empty($day['end_time']) && $day['end_time'] <= $day['start_time']) {
                            $validator->errors()->add("days.{$index}.end_time", 'End time must be after start time.');
                        }
                    }
                }
            },
        ];
    }
}
