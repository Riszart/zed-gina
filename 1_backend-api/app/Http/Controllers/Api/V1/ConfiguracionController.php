<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\LogAuditoria;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ConfiguracionController extends Controller
{
    private const CONFIG_PATH = 'z3dgina_config.json';

    public static function defaultRedesSociales(): array
    {
        return [
            ['id' => 1, 'plataforma' => 'facebook', 'nombre' => 'Facebook', 'url' => 'https://www.facebook.com', 'activo' => true],
            ['id' => 2, 'plataforma' => 'instagram', 'nombre' => 'Instagram', 'url' => 'https://www.instagram.com', 'activo' => true],
            ['id' => 3, 'plataforma' => 'tiktok', 'nombre' => 'TikTok', 'url' => 'https://www.tiktok.com', 'activo' => true],
            ['id' => 4, 'plataforma' => 'youtube', 'nombre' => 'YouTube', 'url' => 'https://www.youtube.com', 'activo' => true],
        ];
    }

    public static function getConfigData(): array
    {
        $defaults = [
            'empresa' => [
                'tiene_ruc' => true,
                'nombre_comercial' => 'ZED-GINA',
                'razon_social' => 'ZED-GINA — Tu Bodega de Confianza',
                'ruc' => '20601234567',
                'direccion' => 'Comunidad Urbana Autogestionaria de Huaycán, Ate Vitarte, Lima, Perú',
                'telefono' => '987 654 321',
                'whatsapp' => '987 654 321',
                'correo' => 'contacto@zedgina.pe',
                'horario' => 'Lunes a Domingo de 06:00 a.m. a 10:00 p.m.',
                'mensaje_pie' => 'ZED-GINA — Calidad, confianza y buenos precios todos los días para tu hogar.',
                'redes_sociales' => self::defaultRedesSociales(),
            ],
            'pedidos_web_habilitados' => true,
            'envios_domicilio_habilitados' => true,
            'mensaje_pedidos_deshabilitados' => 'Los pedidos y envíos online no se encuentran disponibles en estos momentos. Te esperamos en nuestro local.',
            'mensaje_envios_deshabilitados' => 'El envío a domicilio no está disponible en estos momentos. Puedes realizar tu pedido online para recojo rápido en tienda.',
            'twa' => [
                'url_web_https' => 'https://zedgina.pe',
                'url_pos_https' => 'https://pos.zedgina.pe',
                'url_api_https' => 'https://api.zedgina.pe',
                'package_web' => 'com.zedgina.tienda',
                'package_pos' => 'com.zedgina.smartpos',
                'sha256_fingerprint' => 'REEMPLAZAR_CON_HUELLA_SHA256_DEL_KEYSTORE_ANDROID',
            ],
            'carrusel_inicio' => [
                [
                    'id' => 1,
                    'etiqueta' => 'ZED-GINA · TU BODEGA DE CONFIANZA',
                    'titulo' => 'Compra tus abarrotes, bebidas y útiles sin hacer cola',
                    'subtitulo' => 'Explora nuestro catálogo actualizado, aprovecha las ofertas del día y recoge tu pedido en tienda.',
                    'texto_boton' => 'Ver Catálogo Completo',
                    'enlace_unidad' => 'Todos',
                    'tipo_fondo' => 'DEGRADADO_LINEAL',
                    'color_fondo' => '#047857',
                    'color_fondo_2' => '#10b981',
                    'imagen_fondo' => null,
                    'activo' => true,
                ],
                [
                    'id' => 2,
                    'etiqueta' => 'CAMPAÑA Y LIQUIDACIONES',
                    'titulo' => 'Aprovecha las Ofertas Especiales de la Semana',
                    'subtitulo' => 'Descuentos directos en abarrotes, lácteos, bebidas y productos seleccionados.',
                    'texto_boton' => 'Ver Ofertas del Día',
                    'enlace_unidad' => 'Ofertas',
                    'tipo_fondo' => 'DEGRADADO_LINEAL',
                    'color_fondo' => '#065f46',
                    'color_fondo_2' => '#d97706',
                    'imagen_fondo' => null,
                    'activo' => true,
                ],
                [
                    'id' => 3,
                    'etiqueta' => 'FERRETERÍA, LIBRERÍA Y MÁS',
                    'titulo' => 'Todo lo que necesitas en un solo lugar',
                    'subtitulo' => 'Encuentra productos de minimarket, licorería, librería, ferretería y más.',
                    'texto_boton' => 'Explorar Tienda',
                    'enlace_unidad' => 'Todos',
                    'tipo_fondo' => 'DEGRADADO_RADIAL',
                    'color_fondo' => '#059669',
                    'color_fondo_2' => '#064e3b',
                    'imagen_fondo' => null,
                    'activo' => true,
                ],
            ],
        ];

        if (!Storage::disk('local')->exists(self::CONFIG_PATH)) {
            Storage::disk('local')->put(self::CONFIG_PATH, json_encode($defaults, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            return $defaults;
        }

        $raw = json_decode(Storage::disk('local')->get(self::CONFIG_PATH), true);
        if (!is_array($raw)) {
            return $defaults;
        }

        $merged = array_replace_recursive($defaults, $raw);

        if (isset($raw['carrusel_inicio']) && is_array($raw['carrusel_inicio'])) {
            $merged['carrusel_inicio'] = $raw['carrusel_inicio'];
        }

        // Conservar exactamente la lista dinámica de redes_sociales (incluso si el dueño quitó todas)
        if (isset($raw['empresa']) && array_key_exists('redes_sociales', $raw['empresa']) && is_array($raw['empresa']['redes_sociales'])) {
            $merged['empresa']['redes_sociales'] = $raw['empresa']['redes_sociales'];
        }

        return $merged;
    }

    private function saveConfigData(array $data): void
    {
        Storage::disk('local')->put(self::CONFIG_PATH, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }

    public function publica(): JsonResponse
    {
        $cfg = self::getConfigData();
        $cfg['carrusel_inicio'] = array_values(array_filter(
            $cfg['carrusel_inicio'] ?? [],
            fn ($s) => !empty($s['activo'])
        ));

        if (isset($cfg['empresa'])) {
            // Filtrar solo redes sociales activas con URL válida
            $redes = $cfg['empresa']['redes_sociales'] ?? [];
            $cfg['empresa']['redes_sociales'] = array_values(array_filter(
                $redes,
                fn ($r) => !empty($r['activo']) && !empty(trim((string) ($r['url'] ?? '')))
            ));

            // Por privacidad del propietario, nunca exponer teléfonos/WhatsApp personales en la web pública
            unset($cfg['empresa']['telefono'], $cfg['empresa']['whatsapp']);
        }

        return response()->json(['ok' => true, 'data' => $cfg]);
    }

    public function adminShow(): JsonResponse
    {
        return response()->json(['ok' => true, 'data' => self::getConfigData()]);
    }

    // Exclusivo Dueño: modificar datos de la empresa y redes sociales dinámicas
    public function updateEmpresa(Request $request): JsonResponse
    {
        $data = $request->validate([
            'tiene_ruc' => 'required|boolean',
            'nombre_comercial' => 'required|string|max:120',
            'razon_social' => 'nullable|string|max:150',
            'ruc' => 'required_if:tiene_ruc,true|nullable|string|max:20',
            'direccion' => 'required|string|max:220',
            'telefono' => 'nullable|string|max:40',
            'whatsapp' => 'nullable|string|max:40',
            'correo' => 'nullable|email|max:120',
            'horario' => 'required|string|max:120',
            'mensaje_pie' => 'nullable|string|max:250',
            'redes_sociales' => 'nullable|array',
            'redes_sociales.*.id' => 'nullable',
            'redes_sociales.*.plataforma' => 'required_with:redes_sociales|string|max:30',
            'redes_sociales.*.nombre' => 'required_with:redes_sociales|string|max:50',
            'redes_sociales.*.url' => 'required_with:redes_sociales|string|max:250',
            'redes_sociales.*.activo' => 'nullable|boolean',
        ]);

        $tieneRuc = (bool) $data['tiene_ruc'];
        $redesLimpias = [];
        foreach (($data['redes_sociales'] ?? []) as $idx => $red) {
            $url = trim((string) ($red['url'] ?? ''));
            if ($url === '') {
                continue;
            }
            $redesLimpias[] = [
                'id' => $red['id'] ?? ($idx + 1),
                'plataforma' => strtolower(trim((string) ($red['plataforma'] ?? 'web'))),
                'nombre' => trim((string) ($red['nombre'] ?? 'Red Social')),
                'url' => $url,
                'activo' => array_key_exists('activo', $red) ? (bool) $red['activo'] : true,
            ];
        }

        $empresaClean = [
            'tiene_ruc' => $tieneRuc,
            'nombre_comercial' => trim($data['nombre_comercial']),
            'razon_social' => !empty($data['razon_social']) ? trim($data['razon_social']) : trim($data['nombre_comercial']),
            'ruc' => $tieneRuc ? trim((string) ($data['ruc'] ?? '')) : '',
            'direccion' => trim($data['direccion']),
            'telefono' => trim((string) ($data['telefono'] ?? '')),
            'whatsapp' => trim((string) ($data['whatsapp'] ?? '')),
            'correo' => trim((string) ($data['correo'] ?? '')),
            'horario' => trim($data['horario']),
            'mensaje_pie' => trim((string) ($data['mensaje_pie'] ?? '')),
            'redes_sociales' => $redesLimpias,
        ];

        $cfg = self::getConfigData();
        $anterior = $cfg['empresa'];
        $cfg['empresa'] = $empresaClean;
        $this->saveConfigData($cfg);

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'configuracion_empresa',
            idRegistro: 1,
            accion: 'UPDATE',
            campo: 'empresa',
            valorAnterior: $anterior,
            valorNuevo: $empresaClean,
            descripcion: 'Actualización de información de la empresa y redes sociales por el Dueño'
        );

        return response()->json(['ok' => true, 'data' => $cfg]);
    }

    // Dueño / Administrador: 3 modos de pedidos y envíos web
    public function updatePedidosWebToggle(Request $request): JsonResponse
    {
        $data = $request->validate([
            'pedidos_web_habilitados' => 'required|boolean',
            'envios_domicilio_habilitados' => 'required|boolean',
            'mensaje_pedidos_deshabilitados' => 'nullable|string|max:250',
            'mensaje_envios_deshabilitados' => 'nullable|string|max:250',
        ]);

        $cfg = self::getConfigData();
        $anterior = [
            'pedidos_web_habilitados' => $cfg['pedidos_web_habilitados'],
            'envios_domicilio_habilitados' => $cfg['envios_domicilio_habilitados'] ?? true,
        ];

        $cfg['pedidos_web_habilitados'] = (bool) $data['pedidos_web_habilitados'];
        $cfg['envios_domicilio_habilitados'] = (bool) $data['envios_domicilio_habilitados'];

        if (!empty($data['mensaje_pedidos_deshabilitados'])) {
            $cfg['mensaje_pedidos_deshabilitados'] = $data['mensaje_pedidos_deshabilitados'];
        }
        if (!empty($data['mensaje_envios_deshabilitados'])) {
            $cfg['mensaje_envios_deshabilitados'] = $data['mensaje_envios_deshabilitados'];
        }
        $this->saveConfigData($cfg);

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'configuracion_web',
            idRegistro: 1,
            accion: 'UPDATE',
            campo: 'pedidos_web_habilitados',
            valorAnterior: $anterior,
            valorNuevo: [
                'pedidos_web_habilitados' => $cfg['pedidos_web_habilitados'],
                'envios_domicilio_habilitados' => $cfg['envios_domicilio_habilitados'],
            ],
            descripcion: 'Actualizó el estado de pedidos y envíos a domicilio en la tienda web'
        );

        return response()->json(['ok' => true, 'data' => $cfg]);
    }

    // Dueño / Administrador: subir imagen de fondo para banner del carrusel
    public function uploadBannerImage(Request $request): JsonResponse
    {
        $request->validate([
            'imagen' => 'required|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $file = $request->file('imagen');
        $destDir = public_path('uploads/banners');
        if (!is_dir($destDir)) {
            mkdir($destDir, 0755, true);
        }

        $filename = 'banner_' . time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
        $file->move($destDir, $filename);

        $baseHost = rtrim($request->getSchemeAndHttpHost(), '/');
        if (filter_var(env('FORCE_HTTPS', false), FILTER_VALIDATE_BOOLEAN) || str_starts_with((string) config('app.url'), 'https://')) {
            $baseHost = preg_replace('#^http://#i', 'https://', $baseHost);
        }
        $url = $baseHost . '/uploads/banners/' . $filename;

        return response()->json([
            'ok' => true,
            'url' => $url,
        ], 201);
    }

    // Dueño / Administrador: administrar carrusel de portada (Inicio)
    public function updateCarrusel(Request $request): JsonResponse
    {
        $data = $request->validate([
            'slides' => 'required|array|min:1',
            'slides.*.id' => 'required',
            'slides.*.etiqueta' => 'required|string|max:80',
            'slides.*.titulo' => 'required|string|max:140',
            'slides.*.subtitulo' => 'nullable|string|max:240',
            'slides.*.texto_boton' => 'required|string|max:50',
            'slides.*.enlace_unidad' => 'required|string|max:40',
            'slides.*.tipo_fondo' => 'required|in:SOLIDO,DEGRADADO_LINEAL,DEGRADADO_RADIAL,IMAGEN',
            'slides.*.color_fondo' => 'nullable|string|max:20',
            'slides.*.color_fondo_2' => 'nullable|string|max:20',
            'slides.*.imagen_fondo' => 'nullable|string|max:500',
            'slides.*.activo' => 'required|boolean',
        ]);

        $cfg = self::getConfigData();
        $cfg['carrusel_inicio'] = $data['slides'];
        $this->saveConfigData($cfg);

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'configuracion_web',
            idRegistro: 2,
            accion: 'UPDATE',
            campo: 'carrusel_inicio',
            valorAnterior: null,
            valorNuevo: ['total_slides' => count($data['slides'])],
            descripcion: 'Actualizó el carrusel de portada (Inicio) de la tienda web'
        );

        return response()->json(['ok' => true, 'data' => $cfg]);
    }

    // Dueño / Administrador: configurar URLs HTTPS de producción y parámetros TWA Android
    public function updateTwa(Request $request): JsonResponse
    {
        $data = $request->validate([
            'url_web_https' => ['required', 'url', 'regex:#^https://#i', 'max:250'],
            'url_pos_https' => ['required', 'url', 'regex:#^https://#i', 'max:250'],
            'url_api_https' => ['required', 'url', 'regex:#^https://#i', 'max:250'],
            'package_web' => ['required', 'string', 'regex:#^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)+$#', 'max:120'],
            'package_pos' => ['required', 'string', 'regex:#^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)+$#', 'max:120'],
            'sha256_fingerprint' => ['required', 'string', 'max:120'],
        ], [
            'url_web_https.regex' => 'La URL de la Tienda Web debe iniciar obligatoriamente con https://',
            'url_pos_https.regex' => 'La URL del Sistema POS debe iniciar obligatoriamente con https://',
            'url_api_https.regex' => 'La URL de la API debe iniciar obligatoriamente con https://',
        ]);

        $cfg = self::getConfigData();
        $anterior = $cfg['twa'] ?? [];
        $cfg['twa'] = [
            'url_web_https' => rtrim(trim($data['url_web_https']), '/'),
            'url_pos_https' => rtrim(trim($data['url_pos_https']), '/'),
            'url_api_https' => rtrim(trim($data['url_api_https']), '/'),
            'package_web' => trim($data['package_web']),
            'package_pos' => trim($data['package_pos']),
            'sha256_fingerprint' => strtoupper(trim($data['sha256_fingerprint'])),
        ];
        $this->saveConfigData($cfg);

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'configuracion_twa_https',
            idRegistro: 1,
            accion: 'UPDATE',
            campo: 'twa',
            valorAnterior: $anterior,
            valorNuevo: $cfg['twa'],
            descripcion: 'Actualizó URLs HTTPS de producción y Digital Asset Links TWA'
        );

        return response()->json(['ok' => true, 'data' => $cfg]);
    }
}
