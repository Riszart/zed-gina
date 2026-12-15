<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Cliente;
use App\Models\LogAuditoria;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReporteAuditoriaController extends Controller
{
    public function auditoria(Request $request): JsonResponse
    {
        $query = LogAuditoria::with('usuario')->orderByDesc('id');

        if ($tabla = $request->query('tabla')) {
            $query->where('tabla', $tabla);
        }
        if ($idUsuario = $request->query('id_usuario')) {
            $query->where('id_usuario', $idUsuario);
        }
        if ($desde = $request->query('desde')) {
            $query->whereDate('fecha_hora', '>=', $desde);
        }
        if ($hasta = $request->query('hasta')) {
            $query->whereDate('fecha_hora', '<=', $hasta);
        }

        return response()->json(['ok' => true, 'data' => $query->limit(150)->get()]);
    }

    public function ganancias(Request $request): JsonResponse
    {
        $desde = $request->query('desde', now()->subDays(15)->toDateString());
        $hasta = $request->query('hasta', now()->toDateString());

        // Ganancia Neta Real usando costo_unitario_momento congelado (RN-06)
        $totales = DB::table('detalle_ventas as dv')
            ->join('ventas as v', 'v.id', '=', 'dv.id_venta')
            ->where('v.estado', 'Activa')
            ->whereDate('v.fecha', '>=', $desde)
            ->whereDate('v.fecha', '<=', $hasta)
            ->selectRaw('
                COALESCE(SUM(dv.subtotal), 0) as ventas_brutas,
                COALESCE(SUM(dv.cantidad * dv.costo_unitario_momento), 0) as costo_historico_total,
                COALESCE(SUM(dv.subtotal - (dv.cantidad * dv.costo_unitario_momento)), 0) as ganancia_neta_real
            ')
            ->first();

        $porUnidad = DB::table('detalle_ventas as dv')
            ->join('ventas as v', 'v.id', '=', 'dv.id_venta')
            ->join('productos as p', 'p.id', '=', 'dv.id_producto')
            ->join('categorias as c', 'c.id', '=', 'p.id_categoria')
            ->join('unidades_negocio as u', 'u.id', '=', 'c.unidad_negocio_id')
            ->where('v.estado', 'Activa')
            ->whereDate('v.fecha', '>=', $desde)
            ->whereDate('v.fecha', '<=', $hasta)
            ->groupBy('u.id', 'u.nombre')
            ->selectRaw('
                u.nombre as unidad,
                ROUND(SUM(dv.subtotal), 2) as ventas,
                ROUND(SUM(dv.cantidad * dv.costo_unitario_momento), 2) as costo,
                ROUND(SUM(dv.subtotal - (dv.cantidad * dv.costo_unitario_momento)), 2) as ganancia
            ')
            ->get();

        $topProductos = DB::table('detalle_ventas as dv')
            ->join('ventas as v', 'v.id', '=', 'dv.id_venta')
            ->join('productos as p', 'p.id', '=', 'dv.id_producto')
            ->where('v.estado', 'Activa')
            ->whereDate('v.fecha', '>=', $desde)
            ->whereDate('v.fecha', '<=', $hasta)
            ->groupBy('p.id', 'p.nombre')
            ->orderByDesc('total_vendido')
            ->limit(10)
            ->selectRaw('p.nombre, ROUND(SUM(dv.cantidad), 3) as cantidad_vendida, ROUND(SUM(dv.subtotal), 2) as total_vendido')
            ->get();

        $carteraFiados = Cliente::where('activo', true)
            ->where('saldo_deuda', '>', 0)
            ->orderByDesc('saldo_deuda')
            ->get(['id', 'nombre_completo', 'telefono', 'limite_credito', 'saldo_deuda', 'apto_credito']);

        return response()->json([
            'ok' => true,
            'periodo' => ['desde' => $desde, 'hasta' => $hasta],
            'resumen' => [
                'ventas_brutas' => round((float) $totales->ventas_brutas, 2),
                'costo_historico_total' => round((float) $totales->costo_historico_total, 2),
                'ganancia_neta_real' => round((float) $totales->ganancia_neta_real, 2),
            ],
            'por_unidad' => $porUnidad,
            'top_productos' => $topProductos,
            'cartera_fiados' => $carteraFiados,
        ]);
    }
}
