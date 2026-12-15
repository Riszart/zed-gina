<?php

use App\Http\Controllers\Api\V1\ConfiguracionController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'sistema' => 'ZED-GINA SmartPOS & Web API v6.0 (TWA + HTTPS Ready)',
        'estado' => 'operativo',
        'endpoint_base' => '/api/v1',
    ]);
});

// Digital Asset Links oficial para verificación TWA (Trusted Web Activity) en Android / Google Play
Route::get('/.well-known/assetlinks.json', function () {
    $cfg = ConfiguracionController::getConfigData();
    $twa = $cfg['twa'] ?? [];
    $fingerprint = $twa['sha256_fingerprint'] ?? 'REEMPLAZAR_CON_HUELLA_SHA256_DEL_KEYSTORE_ANDROID';

    $links = [
        [
            'relation' => ['delegate_permission/common.handle_all_urls'],
            'target' => [
                'namespace' => 'android_app',
                'package_name' => $twa['package_web'] ?? 'com.zedgina.tienda',
                'sha256_cert_fingerprints' => [$fingerprint],
            ],
        ],
        [
            'relation' => ['delegate_permission/common.handle_all_urls'],
            'target' => [
                'namespace' => 'android_app',
                'package_name' => $twa['package_pos'] ?? 'com.zedgina.smartpos',
                'sha256_cert_fingerprints' => [$fingerprint],
            ],
        ],
    ];

    return response()->json($links, 200, ['Content-Type' => 'application/json']);
});
