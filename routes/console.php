<?php

use App\Jobs\ProcessDailyAbsence;
use App\Models\Sekolah;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::call(function () {
    $timezone = config('sipkl.absence_job.timezone', 'Asia/Jakarta');
    $date = now($timezone)->format('Y-m-d');

    Sekolah::where('is_active', true)
        ->pluck('id')
        ->each(function (int $schoolId) use ($date) {
            ProcessDailyAbsence::dispatch($date, $schoolId);
        });
})->dailyAt('23:59')
  ->timezone(config('sipkl.absence_job.timezone', 'Asia/Jakarta'))
  ->name('process-daily-absence')
  ->withoutOverlapping()
  ->description('Dispatch ProcessDailyAbsence job for all active schools');
