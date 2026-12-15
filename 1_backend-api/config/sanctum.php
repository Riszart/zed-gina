<?php

return [
    'stateful' => explode(',', env('SANCTUM_STATEFUL_DOMAINS', 'localhost:5173,localhost:5174')),
    'guard' => ['web'],
    'expiration' => 480,
    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', 'z3dgina_'),
];
