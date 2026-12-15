<?php

namespace App\Services;

use App\Models\LogAuditoria;
use App\Models\Oferta;
use App\Models\PedidoWeb;
use App\Models\PedidoWebDetalle;
use App\Models\Producto;
use App\Models\ProductoPresentacion;
use App\Models\TurnoCaja;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PedidoWebService
{
    public function crearPedido(array $payload): PedidoWeb
    {
        return DB::transaction(function () use ($payload) {
            $hoy = now()->toDateString();
            $total = 0.00;
            $detalles = [];

            foreach ($payload['items'] as $item) {
                $prod = Producto::where('id', $item['id_producto'])
                    ->where('activo', true)
                    ->where('visible_web', true)
                    ->first();

                if (!$prod) {
                    throw ValidationException::withMessages([
                        'items' => ['Uno de los productos ya no está disponible en catálogo web.'],
                    ]);
                }

                $cantidad = round((float) $item['cantidad'], 3);
                $factor = 1.0;
                $precio = (float) $prod->precio_venta;
                $presId = $item['id_presentacion'] ?? null;

                if ($presId) {
                    $pres = ProductoPresentacion::where('id', $presId)
                        ->where('id_producto', $prod->id)
                        ->where('activo', true)
                        ->first();
                    if ($pres) {
                        $factor = (float) $pres->factor_unidades;
                        $precio = (float) $pres->precio_venta;
                    }
                } else {
                    $oferta = Oferta::where('id_producto', $prod->id)
                        ->where('activo', true)
                        ->whereDate('fecha_inicio', '<=', $hoy)
                        ->whereDate('fecha_fin', '>=', $hoy)
                        ->where('cantidad_minima', '<=', $cantidad)
                        ->orderBy('precio_oferta', 'asc')
                        ->first();
                    if ($oferta && (float) $oferta->precio_oferta < $precio) {
                        $precio = (float) $oferta->precio_oferta;
                    }
                }

                $req = round($cantidad * $factor, 3);
                if ((float) $prod->stock < $req) {
                    throw ValidationException::withMessages([
                        'items' => ["Stock insuficiente para {$prod->nombre}."],
                    ]);
                }

                $sub = round($precio * $cantidad, 2);
                $total = round($total + $sub, 2);

                $detalles[] = [
                    'id_producto' => $prod->id,
                    'id_presentacion' => $presId,
                    'cantidad' => $cantidad,
                    'precio_unitario' => $precio,
                    'subtotal' => $sub,
                    'disponible_local' => true,
                ];
            }

            $siguiente = (PedidoWeb::max('id') ?? 0) + 1;
            $codigo = sprintf('WEB-%04d', $siguiente);

            $pedido = PedidoWeb::create([
                'codigo_pedido' => $codigo,
                'cliente_nombre' => $payload['cliente_nombre'],
                'cliente_telefono' => $payload['cliente_telefono'],
                'cliente_direccion' => $payload['cliente_direccion'] ?? null,
                'modalidad_entrega' => $payload['modalidad_entrega'] ?? 'RECOJO_TIENDA',
                'metodo_pago_previsto' => $payload['metodo_pago_previsto'] ?? 'AL_RECOGER',
                'total' => $total,
                'pago_verificado' => false,
                'estado' => 'PENDIENTE',
                'fecha_pedido' => now(),
            ]);

            foreach ($detalles as $d) {
                $d['id_pedido_web'] = $pedido->id;
                PedidoWebDetalle::create($d);
            }

            return $pedido->load('detalles.producto', 'detalles.presentacion');
        });
    }

    public function entregarPedido(int $pedidoId, array $payload, int $cajeroId): array
    {
        return DB::transaction(function () use ($pedidoId, $payload, $cajeroId) {
            $pedido = PedidoWeb::with(['detalles.producto', 'detalles.presentacion'])
                ->where('id', $pedidoId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($pedido->estado === 'PAGADO_Y_ENTREGADO') {
                return [
                    'status' => 422,
                    'body' => ['ok' => false, 'error' => 'El pedido ya fue pagado y entregado.'],
                ];
            }

            // Prioridad Local: verificar stock físico real al momento de entregar
            $faltantes = [];
            foreach ($pedido->detalles as $det) {
                $prod = Producto::where('id', $det->id_producto)->lockForUpdate()->first();
                $factor = $det->presentacion ? (float) $det->presentacion->factor_unidades : 1.0;
                $req = round((float) $det->cantidad * $factor, 3);

                if (!$prod || (float) $prod->stock < $req) {
                    $det->disponible_local = false;
                    $det->save();
                    $nombre = $prod ? $prod->nombre : ('Producto #' . $det->id_producto);
                    if ($det->presentacion) {
                        $nombre .= ' ' . $det->presentacion->nombre_presentacion;
                    }
                    $faltantes[] = $nombre;
                }
            }

            if (!empty($faltantes)) {
                $pedido->estado = 'CON_FALTANTE_LOCAL';
                $pedido->save();

                return [
                    'status' => 409,
                    'body' => [
                        'ok' => false,
                        'estado' => 'CON_FALTANTE_LOCAL',
                        'faltantes' => $faltantes,
                        'error' => 'Stock agotado por venta física previa en tienda.',
                    ],
                ];
            }

            if (empty($payload['pago_verificado'])) {
                return [
                    'status' => 422,
                    'body' => ['ok' => false, 'error' => 'El cajero debe verificar el pago antes de entregar.'],
                ];
            }

            // Descuento definitivo de stock
            foreach ($pedido->detalles as $det) {
                $prod = Producto::where('id', $det->id_producto)->lockForUpdate()->first();
                $factor = $det->presentacion ? (float) $det->presentacion->factor_unidades : 1.0;
                $req = round((float) $det->cantidad * $factor, 3);
                $prod->stock = round((float) $prod->stock - $req, 3);
                $prod->save();
            }

            // Sumar ingreso real al turno de caja abierto del cajero (si existe)
            $turno = TurnoCaja::where('id_usuario', $cajeroId)
                ->where('estado', 'Abierto')
                ->lockForUpdate()
                ->first();

            $metodoReal = $payload['metodo_pago_real'] ?? ($pedido->metodo_pago_previsto === 'YAPE_CASA' ? 'Yape' : 'Efectivo');
            if ($turno) {
                if ($metodoReal === 'Efectivo') {
                    $turno->total_efectivo_esp = round((float) $turno->total_efectivo_esp + (float) $pedido->total, 2);
                } else {
                    $turno->total_digital_esp = round((float) $turno->total_digital_esp + (float) $pedido->total, 2);
                }
                $turno->save();
            }

            $estadoAnt = $pedido->estado;
            $pedido->pago_verificado = true;
            $pedido->verificado_por = $cajeroId;
            $pedido->estado = 'PAGADO_Y_ENTREGADO';
            $pedido->save();

            LogAuditoria::registrar(
                idUsuario: $cajeroId,
                tabla: 'pedidos_web',
                idRegistro: $pedido->id,
                accion: 'UPDATE',
                campo: 'estado',
                valorAnterior: ['estado' => $estadoAnt],
                valorNuevo: ['estado' => 'PAGADO_Y_ENTREGADO', 'metodo_pago_real' => $metodoReal],
                descripcion: "Entrega verificada pedido web {$pedido->codigo_pedido}"
            );

            return [
                'status' => 200,
                'body' => [
                    'ok' => true,
                    'estado' => 'PAGADO_Y_ENTREGADO',
                    'stock_descontado' => true,
                    'codigo_pedido' => $pedido->codigo_pedido,
                ],
            ];
        });
    }
}
