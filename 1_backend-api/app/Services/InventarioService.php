<?php

namespace App\Services;

use App\Models\AjusteInventario;
use App\Models\Compra;
use App\Models\DetalleCompra;
use App\Models\LogAuditoria;
use App\Models\Producto;
use App\Models\ProductoLote;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventarioService
{
    public function registrarCompra(array $payload, int $usuarioId): Compra
    {
        return DB::transaction(function () use ($payload, $usuarioId) {
            $total = 0.00;
            foreach ($payload['items'] as $item) {
                $total = round($total + ((float) $item['cantidad'] * (float) $item['costo_unitario']), 2);
            }

            $compra = Compra::create([
                'numero_comprobante' => $payload['numero_comprobante'] ?? null,
                'fecha' => now(),
                'fecha_entrega' => $payload['fecha_entrega'] ?? now()->toDateString(),
                'metodo_pago' => $payload['metodo_pago'],
                'total' => $total,
                'id_proveedor' => $payload['id_proveedor'],
                'id_usuario' => $usuarioId,
            ]);

            foreach ($payload['items'] as $item) {
                $prod = Producto::where('id', $item['id_producto'])->lockForUpdate()->firstOrFail();
                $cant = round((float) $item['cantidad'], 3);
                $costo = round((float) $item['costo_unitario'], 2);
                $sub = round($cant * $costo, 2);

                DetalleCompra::create([
                    'id_compra' => $compra->id,
                    'id_producto' => $prod->id,
                    'cantidad' => $cant,
                    'costo_unitario' => $costo,
                    'subtotal' => $sub,
                ]);

                $prod->stock = round((float) $prod->stock + $cant, 3);
                $prod->precio_costo = $costo;
                if (!empty($item['fecha_vencimiento'])) {
                    $prod->fecha_vencimiento = $item['fecha_vencimiento'];
                    ProductoLote::create([
                        'id_producto' => $prod->id,
                        'codigo_lote' => $item['codigo_lote'] ?? ('L-' . now()->format('ymdHis')),
                        'cantidad_inicial' => $cant,
                        'cantidad_disponible' => $cant,
                        'fecha_vencimiento' => $item['fecha_vencimiento'],
                    ]);
                }
                $prod->save();
            }

            LogAuditoria::registrar(
                idUsuario: $usuarioId,
                tabla: 'compras',
                idRegistro: $compra->id,
                accion: 'INSERT',
                campo: null,
                valorAnterior: null,
                valorNuevo: ['total' => $total, 'id_proveedor' => $compra->id_proveedor],
                descripcion: 'Compra registrada a proveedor #' . $compra->id_proveedor
            );

            return $compra->load('proveedor', 'detalles.producto');
        });
    }

    public function registrarAjuste(array $payload, int $usuarioId): AjusteInventario
    {
        return DB::transaction(function () use ($payload, $usuarioId) {
            $prod = Producto::where('id', $payload['id_producto'])->lockForUpdate()->firstOrFail();
            $stockAnterior = (float) $prod->stock;
            $cantidad = round((float) $payload['cantidad'], 3);

            // Para Merma, Daño o Vencimiento la cantidad descuenta si viene positiva
            $delta = in_array($payload['tipo'], ['Merma', 'Daño', 'Vencimiento'], true)
                ? -abs($cantidad)
                : $cantidad;

            $stockResultante = round($stockAnterior + $delta, 3);
            if ($stockResultante < 0) {
                throw ValidationException::withMessages([
                    'cantidad' => ['El ajuste dejaría el stock en negativo.'],
                ]);
            }

            $prod->stock = $stockResultante;
            $prod->save();

            $ajuste = AjusteInventario::create([
                'id_producto' => $prod->id,
                'fecha' => now(),
                'tipo' => $payload['tipo'],
                'cantidad' => $delta,
                'stock_resultante' => $stockResultante,
                'motivo' => $payload['motivo'],
                'id_usuario' => $usuarioId,
            ]);

            LogAuditoria::registrar(
                idUsuario: $usuarioId,
                tabla: 'ajustes_inventario',
                idRegistro: $ajuste->id,
                accion: 'INSERT',
                campo: 'stock',
                valorAnterior: ['stock' => $stockAnterior],
                valorNuevo: ['stock' => $stockResultante, 'tipo' => $payload['tipo'], 'motivo' => $payload['motivo']],
                descripcion: "Ajuste {$payload['tipo']} en {$prod->nombre}"
            );

            return $ajuste->load('producto', 'usuario');
        });
    }
}
