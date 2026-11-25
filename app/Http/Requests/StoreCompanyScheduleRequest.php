<?php

namespace App\Http\Requests;

use Illuminate\Validation\Validator;

class StoreCompanyScheduleRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'effective_from' => ['required', 'date'],
            'effective_to' => ['nullable', 'date', 'after_or_equal:effective_from'],
            'mode' => ['required', 'in:wfo,wfh,hybrid'],
            'timezone' => ['required', 'string', 'timezone:all'],
            'grace_minutes' => ['sometimes', 'integer', 'min:0', 'max:180'],
            'radius' => ['nullable', 'integer', 'min:10', 'max:10000'],
            'days' => ['required', 'array', 'min:1', 'max:7'],
            'days.*.day_of_week' => ['required', 'integer', 'between:0,6', 'distinct'],
            'days.*.is_workday' => ['required', 'boolean'],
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
                        if (!empty($day['break_start']) && !empty($day['break_end']) && $day['break_end'] <= $day['break_start']) {
                            $validator->errors()->add("days.{$index}.break_end", 'Break end must be after break start.');
                        }
                    }
                }
            },
        ];
    }
}
