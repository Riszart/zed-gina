<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Venta;
use App\Services\VentaPosService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VentaPosController extends Controller
{
    public function __construct(private readonly VentaPosService $ventaService) {}

    public function index(Request $request): JsonResponse
    {
        $query = Venta::with(['usuario', 'cliente', 'detalles.producto', 'detalles.presentacion', 'pagos'])
            ->orderByDesc('id');

        if ($fecha = $request->query('fecha')) {
            $query->whereDate('fecha', $fecha);
        }
        if ($desde = $request->query('desde')) {
            $query->whereDate('fecha', '>=', $desde);
        }
        if ($hasta = $request->query('hasta')) {
            $query->whereDate('fecha', '<=', $hasta);
        }

        return response()->json(['ok' => true, 'data' => $query->limit(200)->get()]);
    }

    public function show(int $id): JsonResponse
    {
        $venta = Venta::with(['usuario', 'cliente', 'detalles.producto', 'detalles.presentacion', 'pagos'])
            ->findOrFail($id);

        return response()->json(['ok' => true, 'data' => $venta]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id_turno' => 'required|integer|exists:turnos_caja,id',
            'metodo_pago' => 'required|in:Efectivo,Billetera Digital,Crédito,Mixto',
            'id_cliente' => 'nullable|integer|exists:clientes,id',
            'items' => 'required|array|min:1',
            'items.*.id_producto' => 'required|integer|exists:productos,id',
            'items.*.id_presentacion' => 'nullable|integer|exists:producto_presentaciones,id',
            'items.*.cantidad' => 'required|numeric|gt:0',
            'pagos' => 'nullable|array',
            'pagos.*.metodo_pago' => 'required_with:pagos|in:Efectivo,Yape,Plin',
            'pagos.*.monto' => 'required_with:pagos|numeric|gt:0',
            'pagos.*.monto_recibido' => 'nullable|numeric|min:0',
            'pagos.*.verificado_digital' => 'nullable|boolean',
            'pagos.*.referencia_operacion' => 'nullable|string|max:60',
        ]);

        $resultado = $this->ventaService->procesarVenta($data, $request->user()->id);
        return response()->json($resultado, 201);
    }

    public function anular(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'motivo_anulacion' => 'required|string|min:5|max:150',
        ]);

        $venta = $this->ventaService->anularVentaDelDia($id, $data['motivo_anulacion'], $request->user()->id);

        return response()->json([
            'ok' => true,
            'mensaje' => 'Venta anulada correctamente.',
            'data' => $venta,
        ]);
    }
}
