<?php

namespace App\Http\Requests;

class BulkReviewJournalRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'journal_ids' => ['required', 'array', 'min:1', 'max:50'],
            'journal_ids.*' => ['required', 'integer', 'exists:daily_journals,id'],
            'decision' => ['required', 'in:approved,revision_required'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'journal_ids.max' => 'Cannot review more than 50 journals at once.',
            'journal_ids.*.exists' => 'One or more journal IDs are invalid.',
        ];
    }
}
