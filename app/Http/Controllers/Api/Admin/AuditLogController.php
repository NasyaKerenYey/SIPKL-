<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogController extends BaseController
{
    public function index(Request $request)
    {
        $logs = AuditLog::with('actor:id,name,email,role')
            ->when($request->input('search'), function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('summary', 'like', "%{$search}%")
                        ->orWhere('actor_name', 'like', "%{$search}%")
                        ->orWhere('target_label', 'like', "%{$search}%")
                        ->orWhere('action', 'like', "%{$search}%");
                });
            })
            ->when($request->input('actor_id'), fn ($q, $actorId) => $q->where('actor_id', $actorId))
            ->when($request->input('action'), fn ($q, $action) => $q->where('action', $action))
            ->when($request->input('date_from'), fn ($q, $from) => $q->whereDate('created_at', '>=', $from))
            ->when($request->input('date_to'), fn ($q, $to) => $q->whereDate('created_at', '<=', $to))
            ->orderByDesc('id')
            ->paginate(25);

        return $this->paginateResponse(
            $logs->items(),
            [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ]
        );
    }
}
