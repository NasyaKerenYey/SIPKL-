<?php

namespace App\Http\Requests;

class ReviewJournalRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'decision' => ['required', 'in:approved,revision_required'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
