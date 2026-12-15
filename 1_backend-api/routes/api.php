<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CategoriaController;
use App\Http\Controllers\Api\V1\UnidadNegocioController;
use App\Http\Controllers\Api\V1\ConfiguracionController;
use App\Http\Controllers\Api\V1\CreditoController;
use App\Http\Controllers\Api\V1\OfertaCompraController;
use App\Http\Controllers\Api\V1\PedidoWebController;
use App\Http\Controllers\Api\V1\ProductoController;
use App\Http\Controllers\Api\V1\ReporteAuditoriaController;
use App\Http\Controllers\Api\V1\TurnoCajaController;
use App\Http\Controllers\Api\V1\UsuarioController;
use App\Http\Controllers\Api\V1\VentaPosController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // --- Rutas Públicas: Asistente Inicial & Autenticación ---
    Route::get('/auth/setup-status', [AuthController::class, 'setupStatus']);
    Route::post('/auth/setup-dueno', [AuthController::class, 'setupDueno']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/auth/login-pin', [AuthController::class, 'loginPin']);

    // --- Rutas Públicas: Portal Web Clientes (3_pagina-web-clientes) ---
    Route::get('/web/configuracion', [ConfiguracionController::class, 'publica']);
    Route::get('/web/catalogo', [PedidoWebController::class, 'catalogoPublico']);
    Route::post('/web/pedidos', [PedidoWebController::class, 'crearPedido']);
    Route::get('/web/pedidos/{codigo}', [PedidoWebController::class, 'consultarPedido']);

    // --- Rutas Protegidas con Laravel Sanctum ---
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // --- Operación Caja / POS (Dueno, Administrador, Cajero) ---
        Route::middleware('role:Dueno,Administrador,Cajero')->group(function () {
            Route::get('/productos', [ProductoController::class, 'index']);
            Route::get('/unidades-categorias', [ProductoController::class, 'unidadesCategorias']);

            Route::get('/turnos/actual', [TurnoCajaController::class, 'actual']);
            Route::post('/turnos/abrir', [TurnoCajaController::class, 'abrir']);
            Route::post('/turnos/{id}/cerrar', [TurnoCajaController::class, 'cerrar']);
            Route::get('/turnos/historial', [TurnoCajaController::class, 'historial']);

            Route::get('/pos/ventas', [VentaPosController::class, 'index']);
            Route::get('/pos/ventas/{id}', [VentaPosController::class, 'show']);
            Route::post('/pos/ventas', [VentaPosController::class, 'store']);

            Route::get('/fiados/clientes', [CreditoController::class, 'clientes']);
            Route::post('/fiados/clientes', [CreditoController::class, 'storeCliente']);
            Route::put('/fiados/clientes/{id}', [CreditoController::class, 'updateCliente']);
            Route::get('/fiados/clientes/{id}/historial', [CreditoController::class, 'historialCliente']);
            Route::post('/fiados/abonos', [CreditoController::class, 'registrarAbono']);

            Route::get('/web/pedidos', [PedidoWebController::class, 'bandejaCaja']);
            Route::post('/web/pedidos/{id}/entregar', [PedidoWebController::class, 'entregarPedido']);
        });

        // --- Administración, Inventario, Ofertas y Anulaciones (Dueno, Administrador) ---
        Route::middleware('role:Dueno,Administrador')->group(function () {
            Route::post('/ventas/{id}/anular', [VentaPosController::class, 'anular']);

            Route::get('/secciones', [UnidadNegocioController::class, 'index']);
            Route::post('/secciones', [UnidadNegocioController::class, 'store']);
            Route::put('/secciones/{id}', [UnidadNegocioController::class, 'update']);
            Route::patch('/secciones/{id}/activo', [UnidadNegocioController::class, 'toggleActivo']);

            Route::get('/categorias', [CategoriaController::class, 'index']);
            Route::post('/categorias', [CategoriaController::class, 'store']);
            Route::put('/categorias/{id}', [CategoriaController::class, 'update']);
            Route::patch('/categorias/{id}/activo', [CategoriaController::class, 'toggleActivo']);

            Route::post('/productos/imagen', [ProductoController::class, 'uploadImagen']);
            Route::post('/productos', [ProductoController::class, 'store']);
            Route::put('/productos/{id}', [ProductoController::class, 'update']);
            Route::patch('/productos/{id}/activo', [ProductoController::class, 'toggleActivo']);
            Route::post('/productos/{id}/presentaciones', [ProductoController::class, 'storePresentacion']);
            Route::post('/productos/{id}/lotes', [ProductoController::class, 'storeLote']);
            Route::get('/inventario/alertas', [ProductoController::class, 'alertas']);

            Route::get('/configuracion', [ConfiguracionController::class, 'adminShow']);
            Route::put('/configuracion/pedidos-web', [ConfiguracionController::class, 'updatePedidosWebToggle']);
            Route::put('/configuracion/carrusel', [ConfiguracionController::class, 'updateCarrusel']);
            Route::put('/configuracion/twa', [ConfiguracionController::class, 'updateTwa']);
            Route::post('/configuracion/carrusel/imagen', [ConfiguracionController::class, 'uploadBannerImage']);

            Route::get('/ofertas', [OfertaCompraController::class, 'ofertas']);
            Route::post('/ofertas', [OfertaCompraController::class, 'storeOferta']);
            Route::post('/ofertas/masivas', [OfertaCompraController::class, 'storeOfertasMasivas']);
            Route::patch('/ofertas/{id}/activo', [OfertaCompraController::class, 'toggleOferta']);

            Route::get('/proveedores', [OfertaCompraController::class, 'proveedores']);
            Route::post('/proveedores', [OfertaCompraController::class, 'storeProveedor']);
            Route::put('/proveedores/{id}', [OfertaCompraController::class, 'updateProveedor']);
            Route::patch('/proveedores/{id}/activo', [OfertaCompraController::class, 'toggleProveedor']);
            Route::get('/compras', [OfertaCompraController::class, 'compras']);
            Route::post('/compras', [OfertaCompraController::class, 'storeCompra']);
            Route::get('/inventario/ajustes', [OfertaCompraController::class, 'ajustes']);
            Route::post('/inventario/ajustes', [OfertaCompraController::class, 'storeAjuste']);
        });

        // --- Exclusividad Dueño: Usuarios, Auditoría Inmutable y Ganancia Neta Real ---
        Route::middleware('role:Dueno')->group(function () {
            Route::get('/usuarios', [UsuarioController::class, 'index']);
            Route::post('/usuarios', [UsuarioController::class, 'store']);
            Route::put('/usuarios/{id}', [UsuarioController::class, 'update']);
            Route::patch('/usuarios/{id}/activo', [UsuarioController::class, 'toggleActivo']);

            Route::get('/auditoria', [ReporteAuditoriaController::class, 'auditoria']);
            Route::get('/reportes/ganancias', [ReporteAuditoriaController::class, 'ganancias']);
            Route::put('/configuracion/empresa', [ConfiguracionController::class, 'updateEmpresa']);
        });
    });
});
