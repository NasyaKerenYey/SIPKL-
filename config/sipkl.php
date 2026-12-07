<?php

return [

    /*
    |--------------------------------------------------------------------------
    | SIPKL Application Policy Configuration
    |--------------------------------------------------------------------------
    |
    | Centralized policy thresholds for the SIPKL system. Avoid scattering
    | magic values across controllers and services.
    |
    */

    // Attendance
    'attendance' => [
        'checkout_cutoff_time' => env('SIPKL_CHECKOUT_CUTOFF', '23:59'),
        'max_evidence_size_kb' => env('SIPKL_MAX_EVIDENCE_KB', 5120),    // 5 MB
        'allowed_evidence_mimes' => ['image/jpeg', 'image/png', 'image/webp'],
        'max_grace_minutes' => env('SIPKL_MAX_GRACE_MINUTES', 30),
    ],

    // Journals
    'journal' => [
        'min_description_length' => env('SIPKL_JOURNAL_MIN_LENGTH', 50),
        'max_description_length' => env('SIPKL_JOURNAL_MAX_LENGTH', 5000),
        'bulk_review_max' => env('SIPKL_BULK_REVIEW_MAX', 50),
    ],

    // Leave
    'leave' => [
        'max_range_days' => env('SIPKL_LEAVE_MAX_DAYS', 31),
        'allowed_categories' => ['sick', 'permission', 'school_dispensation'],
    ],

    // Assessment
    'assessment' => [
        'score_min' => 0,
        'score_max' => 100,
        'score_precision' => 2,
        'categories' => ['technical', 'industry_attitude', 'academic', 'report'],
        'mentor_categories' => ['technical', 'industry_attitude'],
        'teacher_categories' => ['academic', 'report'],
    ],

    // Projects
    'project' => [
        'max_per_placement' => env('SIPKL_MAX_PROJECTS', 10),
        'progress_min' => 0,
        'progress_max' => 100,
    ],

    // Files / Attachments
    'files' => [
        'private_disk' => env('SIPKL_PRIVATE_DISK', 'local'),
        'max_file_size_kb' => env('SIPKL_MAX_FILE_KB', 10240),  // 10 MB
        'allowed_mimes' => [
            'image/jpeg', 'image/png', 'image/webp',
            'application/pdf',
        ],
    ],

    // Tokens & Security
    'security' => [
        'activation_token_hours' => env('SIPKL_ACTIVATION_TOKEN_HOURS', 24),
        'sanctum_expiration_minutes' => env('SANCTUM_TOKEN_EXPIRATION', 10080),
    ],

    // Frontend URLs
    'frontend' => [
        'url' => env('FRONTEND_URL', 'https://app.sipkl.example.com'),
        'activation_path' => env('FRONTEND_ACTIVATION_PATH', '/activate'),
    ],

    // Daily Absence Job
    'absence_job' => [
        'schedule_time' => env('SIPKL_ABSENCE_JOB_TIME', '23:59'),
        'timezone' => env('SIPKL_TIMEZONE', 'Asia/Jakarta'),
    ],

    // Notifications
    'notifications' => [
        'channels' => ['database'],
        'queue' => env('SIPKL_NOTIFICATION_QUEUE', 'notifications'),
    ],

    // Audit
    'audit' => [
        'retention_days' => env('SIPKL_AUDIT_RETENTION_DAYS', 365),
        'per_page' => 25,
    ],
];
