<?php

$extraOrigins = array_filter(array_map(
    'trim',
    explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))
));

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie', 'uploads/*', '.well-known/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_unique(array_filter(array_merge([
        env('FRONTEND_POS_URL', 'http://localhost:5173'),
        env('FRONTEND_WEB_URL', 'http://localhost:5174'),
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5174',
    ], $extraOrigins)))),
    'allowed_origins_patterns' => [
        '#^http://(localhost|127\.0\.0\.1|192\.168\.[0-9]+\.[0-9]+|10\.[0-9]+\.[0-9]+\.[0-9]+|172\.(1[6-9]|2[0-9]|3[0-1])\.[0-9]+\.[0-9]+):(5173|5174)$#',
        '#^https://([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(:[0-9]+)?$#',
    ],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => true,
];
