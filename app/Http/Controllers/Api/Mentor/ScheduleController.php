<?php

namespace App\Http\Controllers\Api\Mentor;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreCompanyHolidayRequest;
use App\Http\Requests\StoreCompanyScheduleRequest;
use App\Http\Requests\UpdateCompanyScheduleRequest;
use App\Http\Resources\CompanyHolidayResource;
use App\Http\Resources\CompanyWorkScheduleResource;
use App\Models\CompanyHoliday;
use App\Models\CompanyWorkSchedule;
use App\Services\AuditService;
use App\Services\ScheduleService;
use Carbon\Carbon;
use Illuminate\Http\Request;

class ScheduleController extends BaseController
{
    public function __construct(private ScheduleService $scheduleService)
    {
    }

    public function index(Request $request)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $schedules = CompanyWorkSchedule::where('perusahaan_id', $mentor->perusahaan_id)
            ->with(['scheduleDays', 'holidays'])
            ->orderByDesc('effective_from')
            ->get();

        $activeSchedule = $this->scheduleService->resolveEffectiveSchedule(
            $mentor->perusahaan_id,
            Carbon::now()->format('Y-m-d')
        );

        return response()->json([
            'data' => [
                'active_schedule' => $activeSchedule ? new CompanyWorkScheduleResource($activeSchedule) : null,
                'schedules' => CompanyWorkScheduleResource::collection($schedules),
            ],
        ]);
    }

    public function store(StoreCompanyScheduleRequest $request)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $company = $mentor->perusahaan;
        $schedule = $this->scheduleService->createSchedule($company, $request->validated());

        AuditService::log(
            $request->user()->id,
            'mentor.schedule.created',
            CompanyWorkSchedule::class,
            $schedule->id,
            null,
            null,
            null,
            $request
        );

        return response()->json([
            'message' => 'Company work schedule created',
            'data' => new CompanyWorkScheduleResource($schedule),
        ], 201);
    }

    public function update(UpdateCompanyScheduleRequest $request)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $schedule = $request->filled('schedule_id')
            ? CompanyWorkSchedule::findOrFail($request->schedule_id)
            : $this->scheduleService->resolveEffectiveSchedule(
                $mentor->perusahaan_id,
                Carbon::now()->format('Y-m-d')
            ) ?? CompanyWorkSchedule::where('perusahaan_id', $mentor->perusahaan_id)
                ->orderByDesc('effective_from')
                ->first();

        if (!$schedule) {
            return response()->json(['message' => 'No work schedule found for company'], 404);
        }

        if ($schedule->perusahaan_id !== $mentor->perusahaan_id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $before = $schedule->toArray();

        $updated = $this->scheduleService->updateSchedule($schedule, $request->validated());

        $after = $updated->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'mentor.schedule.updated',
            CompanyWorkSchedule::class,
            $schedule->id,
            null,
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Company work schedule updated',
            'data' => new CompanyWorkScheduleResource($updated),
        ]);
    }

    public function indexHolidays(Request $request)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $holidays = CompanyHoliday::whereHas('schedule', function ($q) use ($mentor) {
            $q->where('perusahaan_id', $mentor->perusahaan_id);
        })
            ->orderByDesc('date')
            ->paginate(30);

        return CompanyHolidayResource::collection($holidays);
    }

    public function storeHoliday(StoreCompanyHolidayRequest $request)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        if ($request->filled('perusahaan_schedule_id')) {
            $targetSchedule = CompanyWorkSchedule::findOrFail($request->perusahaan_schedule_id);
            if ($targetSchedule->perusahaan_id !== $mentor->perusahaan_id) {
                return response()->json(['message' => 'Forbidden'], 403);
            }
        }

        $holiday = $this->scheduleService->createHoliday($mentor->perusahaan, $request->validated());

        AuditService::log(
            $request->user()->id,
            'mentor.holiday.created',
            CompanyHoliday::class,
            $holiday->id,
            null,
            null,
            null,
            $request
        );

        return response()->json([
            'message' => 'Company holiday created',
            'data' => new CompanyHolidayResource($holiday),
        ], 201);
    }

    public function destroyHoliday(Request $request, CompanyHoliday $holiday)
    {
        $mentor = $request->user()->mentor;

        if (!$mentor) {
            return response()->json(['message' => 'Mentor profile not found'], 404);
        }

        $holiday->loadMissing('schedule');
        if ($holiday->schedule->perusahaan_id !== $mentor->perusahaan_id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $before = $holiday->toArray();

        $this->scheduleService->deleteHoliday($holiday);

        AuditService::log(
            $request->user()->id,
            'mentor.holiday.deleted',
            CompanyHoliday::class,
            $holiday->id,
            null,
            $before,
            [],
            $request
        );

        return response()->json([
            'message' => 'Company holiday deleted',
        ]);
    }
}
