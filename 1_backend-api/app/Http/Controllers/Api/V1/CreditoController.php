<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Cliente;
use App\Services\CreditoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CreditoController extends Controller
{
    public function __construct(private readonly CreditoService $creditoService) {}

    public function clientes(Request $request): JsonResponse
    {
        $query = Cliente::orderBy('nombre_completo');
        if (!$request->boolean('incluir_inactivos')) {
            $query->where('activo', true);
        }
        return response()->json(['ok' => true, 'data' => $query->get()]);
    }

    public function storeCliente(Request $request): JsonResponse
    {
        $data = $request->validate([
            'documento' => 'nullable|string|max:15|unique:clientes,documento',
            'nombre_completo' => 'required|string|max:120',
            'telefono' => 'nullable|string|max:20',
            'direccion' => 'nullable|string|max:200',
            'limite_credito' => 'required|numeric|min:0',
            'apto_credito' => 'boolean',
        ]);

        $cliente = Cliente::create($data);
        return response()->json(['ok' => true, 'data' => $cliente], 201);
    }

    public function updateCliente(Request $request, int $id): JsonResponse
    {
        $cliente = Cliente::findOrFail($id);
        $data = $request->validate([
            'nombre_completo' => 'sometimes|string|max:120',
            'telefono' => 'nullable|string|max:20',
            'direccion' => 'nullable|string|max:200',
            'limite_credito' => 'sometimes|numeric|min:0',
            'apto_credito' => 'sometimes|boolean',
            'activo' => 'sometimes|boolean',
        ]);
        $cliente->fill($data);
        $cliente->save();

        return response()->json(['ok' => true, 'data' => $cliente]);
    }

    public function historialCliente(int $id): JsonResponse
    {
        $cliente = Cliente::with([
            'ventas' => fn ($q) => $q->where('metodo_pago', 'Crédito')->with(['detalles.producto', 'detalles.presentacion'])->orderByDesc('id'),
            'abonos' => fn ($q) => $q->with('usuario')->orderByDesc('id'),
        ])->findOrFail($id);

        return response()->json(['ok' => true, 'data' => $cliente]);
    }

    public function registrarAbono(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id_cliente' => 'required|integer|exists:clientes,id',
            'id_venta' => 'nullable|integer|exists:ventas,id',
            'id_turno' => 'required|integer|exists:turnos_caja,id',
            'monto' => 'required|numeric|gt:0',
            'metodo_pago' => 'required|in:Efectivo,Yape,Plin',
            'observacion' => 'nullable|string|max:150',
        ]);

        $abono = $this->creditoService->registrarAbono($data, $request->user()->id);

        return response()->json(['ok' => true, 'data' => $abono], 201);
    }
}
