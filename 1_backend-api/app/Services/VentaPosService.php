<?php

namespace App\Services;

use App\Http\Controllers\Api\V1\ConfiguracionController;
use App\Models\Cliente;
use App\Models\Correlativo;
use App\Models\DetalleVenta;
use App\Models\LogAuditoria;
use App\Models\Oferta;
use App\Models\PedidoWeb;
use App\Models\Producto;
use App\Models\ProductoLote;
use App\Models\ProductoPresentacion;
use App\Models\TurnoCaja;
use App\Models\Venta;
use App\Models\VentaPago;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VentaPosService
{
    public function procesarVenta(array $payload, int $usuarioId): array
    {
        return DB::transaction(function () use ($payload, $usuarioId) {
            $turno = TurnoCaja::where('id', $payload['id_turno'])
                ->where('estado', 'Abierto')
                ->lockForUpdate()
                ->first();

            if (!$turno) {
                throw ValidationException::withMessages([
                    'id_turno' => ['Debe existir un turno de caja abierto para registrar ventas.'],
                ]);
            }

            $hoy = now()->toDateString();
            $totalVenta = 0.00;
            $lineasPreparadas = [];

            foreach ($payload['items'] as $item) {
                $producto = Producto::where('id', $item['id_producto'])
                    ->where('activo', true)
                    ->lockForUpdate()
                    ->first();

                if (!$producto) {
                    throw ValidationException::withMessages([
                        'items' => ['Producto no encontrado o inactivo (ID: ' . $item['id_producto'] . ').'],
                    ]);
                }

                $cantidad = (float) $item['cantidad'];
                if ($cantidad <= 0) {
                    throw ValidationException::withMessages([
                        'items' => ['La cantidad debe ser mayor a 0.'],
                    ]);
                }

                if ($producto->tipo_unidad === 'Unidad' && fmod($cantidad, 1.0) !== 0.0) {
                    throw ValidationException::withMessages([
                        'items' => ["El producto {$producto->nombre} se vende por Unidad entera."],
                    ]);
                }

                $factor = 1.0;
                $precioUnitario = (float) $producto->precio_venta;
                $presentacionId = $item['id_presentacion'] ?? null;

                if ($presentacionId) {
                    $presentacion = ProductoPresentacion::where('id', $presentacionId)
                        ->where('id_producto', $producto->id)
                        ->where('activo', true)
                        ->first();
                    if (!$presentacion) {
                        throw ValidationException::withMessages([
                            'items' => ['Presentación inválida para ' . $producto->nombre],
                        ]);
                    }
                    $factor = (float) $presentacion->factor_unidades;
                    $precioUnitario = (float) $presentacion->precio_venta;
                }

                $unidadesRequeridas = round($cantidad * $factor, 3);
                if ((float) $producto->stock < $unidadesRequeridas) {
                    throw ValidationException::withMessages([
                        'items' => ["Stock insuficiente para {$producto->nombre}. Disponible: {$producto->stock}"],
                    ]);
                }

                // Aplicar oferta vigente automática si no es presentación empaquetada o si cumple cantidad mínima
                $ofertaAplicadaId = null;
                if (!$presentacionId) {
                    $oferta = Oferta::where('id_producto', $producto->id)
                        ->where('activo', true)
                        ->whereDate('fecha_inicio', '<=', $hoy)
                        ->whereDate('fecha_fin', '>=', $hoy)
                        ->where('cantidad_minima', '<=', $cantidad)
                        ->orderBy('precio_oferta', 'asc')
                        ->first();

                    if ($oferta && (float) $oferta->precio_oferta < $precioUnitario) {
                        $precioUnitario = (float) $oferta->precio_oferta;
                        $ofertaAplicadaId = $oferta->id;
                    }
                }

                $subtotalLinea = round($precioUnitario * $cantidad, 2);
                $totalVenta = round($totalVenta + $subtotalLinea, 2);

                $lineasPreparadas[] = [
                    'producto' => $producto,
                    'id_presentacion' => $presentacionId,
                    'id_oferta' => $ofertaAplicadaId,
                    'cantidad' => round($cantidad, 3),
                    'unidades_descontar' => $unidadesRequeridas,
                    'precio_unitario' => $precioUnitario,
                    'costo_unitario_momento' => round((float) $producto->precio_costo * $factor, 2),
                    'subtotal' => $subtotalLinea,
                ];
            }

            // RN-02: IGV Informativo (18 % incluido)
            $subtotalBase = round($totalVenta / 1.18, 2);
            $igvInformativo = round($totalVenta - $subtotalBase, 2);

            // RN-07: Correlativo automático B001-XXXXXX
            $correlativo = Correlativo::where('tipo_comprobante', 'Boleta')
                ->lockForUpdate()
                ->first();

            if (!$correlativo) {
                $correlativo = Correlativo::create([
                    'tipo_comprobante' => 'Boleta',
                    'serie' => 'B001',
                    'ultimo_numero' => 0,
                ]);
            }

            $correlativo->ultimo_numero += 1;
            $correlativo->save();
            $numeroBoleta = sprintf('%s-%06d', $correlativo->serie, $correlativo->ultimo_numero);

            $metodoPago = $payload['metodo_pago'];
            $clienteId = $payload['id_cliente'] ?? null;
            $pagosInput = $payload['pagos'] ?? [];

            // Validación según método de pago
            if ($metodoPago === 'Crédito') {
                // RN-01: Triple filtro automático
                $cliente = Cliente::where('id', $clienteId)->lockForUpdate()->first();
                if (!$cliente || !$cliente->apto_credito || !$cliente->activo) {
                    throw ValidationException::withMessages([
                        'id_cliente' => ['Cliente no apto para crédito o inactivo (Triple Filtro RN-01).'],
                    ]);
                }
                $cupoDisponible = round((float) $cliente->limite_credito - (float) $cliente->saldo_deuda, 2);
                if ($cupoDisponible < $totalVenta) {
                    throw ValidationException::withMessages([
                        'id_cliente' => ["Excede límite de crédito disponible (Cupo: S/ {$cupoDisponible})."],
                    ]);
                }
                // Separación contable: suma saldo_deuda, NO suma efectivo a caja del día
                $cliente->saldo_deuda = round((float) $cliente->saldo_deuda + $totalVenta, 2);
                $cliente->save();
            } else {
                if (empty($pagosInput)) {
                    throw ValidationException::withMessages([
                        'pagos' => ['Debe especificar el desglose de pagos recibidos.'],
                    ]);
                }
                $sumaPagos = 0.00;
                foreach ($pagosInput as $pago) {
                    if (in_array($pago['metodo_pago'], ['Yape', 'Plin'], true) && empty($pago['verificado_digital'])) {
                        throw ValidationException::withMessages([
                            'pagos' => ['Debe confirmar recepción del abono digital (verificado_digital=true)'],
                        ]);
                    }
                    $sumaPagos = round($sumaPagos + (float) $pago['monto'], 2);
                }
                if (abs($sumaPagos - $totalVenta) > 0.01) {
                    throw ValidationException::withMessages([
                        'pagos' => ["La suma de pagos (S/ {$sumaPagos}) no coincide con el total (S/ {$totalVenta})."],
                    ]);
                }
            }

            $venta = Venta::create([
                'id_turno' => $turno->id,
                'numero_boleta' => $numeroBoleta,
                'fecha' => now(),
                'subtotal' => $subtotalBase,
                'igv' => $igvInformativo,
                'total' => $totalVenta,
                'metodo_pago' => $metodoPago,
                'estado' => 'Activa',
                'id_usuario' => $usuarioId,
                'id_cliente' => $clienteId,
            ]);

            $productosAfectados = [];
            foreach ($lineasPreparadas as $linea) {
                DetalleVenta::create([
                    'id_venta' => $venta->id,
                    'id_producto' => $linea['producto']->id,
                    'id_presentacion' => $linea['id_presentacion'],
                    'id_oferta' => $linea['id_oferta'],
                    'cantidad' => $linea['cantidad'],
                    'precio_unitario' => $linea['precio_unitario'],
                    'costo_unitario_momento' => $linea['costo_unitario_momento'],
                    'subtotal' => $linea['subtotal'],
                ]);

                // Descontar stock general y lotes FEFO
                $prod = $linea['producto'];
                $prod->stock = round((float) $prod->stock - $linea['unidades_descontar'], 3);
                $prod->save();
                $this->descontarLotesFefo($prod->id, $linea['unidades_descontar']);
                $productosAfectados[] = $prod->id;
            }

            // Registrar venta_pagos y sumar al turno de caja si NO es Crédito
            if ($metodoPago !== 'Crédito') {
                foreach ($pagosInput as $pago) {
                    $monto = round((float) $pago['monto'], 2);
                    $recibido = isset($pago['monto_recibido']) ? round((float) $pago['monto_recibido'], 2) : $monto;
                    $vuelto = $pago['metodo_pago'] === 'Efectivo' ? max(0.00, round($recibido - $monto, 2)) : 0.00;

                    VentaPago::create([
                        'id_venta' => $venta->id,
                        'metodo_pago' => $pago['metodo_pago'],
                        'monto' => $monto,
                        'monto_recibido' => $recibido,
                        'vuelto' => $vuelto,
                        'verificado_digital' => !empty($pago['verificado_digital']),
                        'referencia_operacion' => $pago['referencia_operacion'] ?? null,
                    ]);

                    if ($pago['metodo_pago'] === 'Efectivo') {
                        $turno->total_efectivo_esp = round((float) $turno->total_efectivo_esp + $monto, 2);
                    } else {
                        $turno->total_digital_esp = round((float) $turno->total_digital_esp + $monto, 2);
                    }
                }
                $turno->save();
            }

            // Prioridad Local: verificar si la venta física agotó stock de pedidos web pendientes
            $this->verificarFaltantesPedidosWeb($productosAfectados);

            // RN-08: Auditoría inmutable
            LogAuditoria::registrar(
                idUsuario: $usuarioId,
                tabla: 'ventas',
                idRegistro: $venta->id,
                accion: 'INSERT',
                campo: null,
                valorAnterior: null,
                valorNuevo: [
                    'numero_boleta' => $numeroBoleta,
                    'total' => $totalVenta,
                    'metodo_pago' => $metodoPago,
                    'id_cliente' => $clienteId,
                ],
                descripcion: "Venta POS {$numeroBoleta} ({$metodoPago})"
            );

            $itemsBoleta = array_map(fn ($l) => [
                'nombre' => $l['producto']->nombre,
                'tipo_unidad' => $l['producto']->tipo_unidad,
                'cantidad' => $l['cantidad'],
                'precio_unitario' => $l['precio_unitario'],
                'subtotal' => $l['subtotal'],
            ], $lineasPreparadas);

            return [
                'ok' => true,
                'venta_id' => $venta->id,
                'numero_boleta' => $numeroBoleta,
                'fecha' => $venta->fecha->format('d/m/Y H:i'),
                'subtotal' => $subtotalBase,
                'igv' => $igvInformativo,
                'total' => $totalVenta,
                'metodo_pago' => $metodoPago,
                'items' => $itemsBoleta,
                'empresa' => ConfiguracionController::getConfigData()['empresa'] ?? null,
            ];
        });
    }

    public function anularVentaDelDia(int $ventaId, string $motivo, int $usuarioId): Venta
    {
        return DB::transaction(function () use ($ventaId, $motivo, $usuarioId) {
            $venta = Venta::with(['detalles.presentacion', 'pagos'])
                ->where('id', $ventaId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($venta->estado === 'Anulada') {
                throw ValidationException::withMessages([
                    'venta' => ['La venta ya se encuentra anulada.'],
                ]);
            }

            if ($venta->fecha->toDateString() !== now()->toDateString()) {
                throw ValidationException::withMessages([
                    'venta' => ['Solo se pueden anular ventas activas del día en curso (RF-12).'],
                ]);
            }

            foreach ($venta->detalles as $det) {
                $factor = $det->presentacion ? (float) $det->presentacion->factor_unidades : 1.0;
                $unidadesRestaurar = round((float) $det->cantidad * $factor, 3);
                $prod = Producto::where('id', $det->id_producto)->lockForUpdate()->first();
                if ($prod) {
                    $prod->stock = round((float) $prod->stock + $unidadesRestaurar, 3);
                    $prod->save();
                }
            }

            if ($venta->metodo_pago === 'Crédito' && $venta->id_cliente) {
                $cliente = Cliente::where('id', $venta->id_cliente)->lockForUpdate()->first();
                if ($cliente) {
                    $cliente->saldo_deuda = max(0.00, round((float) $cliente->saldo_deuda - (float) $venta->total, 2));
                    $cliente->save();
                }
            } else {
                $turno = TurnoCaja::where('id', $venta->id_turno)->lockForUpdate()->first();
                if ($turno && $turno->estado === 'Abierto') {
                    foreach ($venta->pagos as $pago) {
                        if ($pago->metodo_pago === 'Efectivo') {
                            $turno->total_efectivo_esp = max(0.00, round((float) $turno->total_efectivo_esp - (float) $pago->monto, 2));
                        } else {
                            $turno->total_digital_esp = max(0.00, round((float) $turno->total_digital_esp - (float) $pago->monto, 2));
                        }
                    }
                    $turno->save();
                }
            }

            $venta->estado = 'Anulada';
            $venta->motivo_anulacion = $motivo;
            $venta->fecha_anulacion = now();
            $venta->id_usuario_anula = $usuarioId;
            $venta->save();

            LogAuditoria::registrar(
                idUsuario: $usuarioId,
                tabla: 'ventas',
                idRegistro: $venta->id,
                accion: 'UPDATE',
                campo: 'estado',
                valorAnterior: ['estado' => 'Activa'],
                valorNuevo: ['estado' => 'Anulada', 'motivo_anulacion' => $motivo],
                descripcion: "Anulación venta {$venta->numero_boleta}: {$motivo}"
            );

            return $venta;
        });
    }

    private function descontarLotesFefo(int $productoId, float $unidades): void
    {
        $restante = $unidades;
        $lotes = ProductoLote::where('id_producto', $productoId)
            ->where('cantidad_disponible', '>', 0)
            ->orderByRaw('fecha_vencimiento IS NULL, fecha_vencimiento ASC')
            ->lockForUpdate()
            ->get();

        foreach ($lotes as $lote) {
            if ($restante <= 0) {
                break;
            }
            $disp = (float) $lote->cantidad_disponible;
            $tomar = min($disp, $restante);
            $lote->cantidad_disponible = round($disp - $tomar, 3);
            $lote->save();
            $restante = round($restante - $tomar, 3);
        }
    }

    public function verificarFaltantesPedidosWeb(array $productosIds): void
    {
        if (empty($productosIds)) {
            return;
        }

        $pedidosPendientes = PedidoWeb::with(['detalles.presentacion', 'detalles.producto'])
            ->whereIn('estado', ['PENDIENTE', 'LISTO_RECOJO'])
            ->whereHas('detalles', fn ($q) => $q->whereIn('id_producto', $productosIds))
            ->lockForUpdate()
            ->get();

        foreach ($pedidosPendientes as $pedido) {
            $tieneFaltante = false;
            foreach ($pedido->detalles as $det) {
                $factor = $det->presentacion ? (float) $det->presentacion->factor_unidades : 1.0;
                $req = round((float) $det->cantidad * $factor, 3);
                $disponible = $det->producto && (float) $det->producto->stock >= $req;
                if (!$disponible) {
                    $tieneFaltante = true;
                }
                if ((bool) $det->disponible_local !== $disponible) {
                    $det->disponible_local = $disponible;
                    $det->save();
                }
            }
            if ($tieneFaltante && $pedido->estado !== 'CON_FALTANTE_LOCAL') {
                $estadoAnt = $pedido->estado;
                $pedido->estado = 'CON_FALTANTE_LOCAL';
                $pedido->save();
                LogAuditoria::registrar(
                    idUsuario: null,
                    tabla: 'pedidos_web',
                    idRegistro: $pedido->id,
                    accion: 'UPDATE',
                    campo: 'estado',
                    valorAnterior: ['estado' => $estadoAnt],
                    valorNuevo: ['estado' => 'CON_FALTANTE_LOCAL'],
                    descripcion: "Stock agotado por venta presencial local para pedido {$pedido->codigo_pedido}"
                );
            }
        }
    }
}
