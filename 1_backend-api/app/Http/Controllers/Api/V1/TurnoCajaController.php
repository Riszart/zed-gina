<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\LogAuditoria;
use App\Models\TurnoCaja;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TurnoCajaController extends Controller
{
    public function actual(Request $request): JsonResponse
    {
        $turno = TurnoCaja::with('usuario')
            ->where('estado', 'Abierto')
            ->latest('id')
            ->first();

        return response()->json(['ok' => true, 'data' => $turno]);
    }

    public function abrir(Request $request): JsonResponse
    {
        $existente = TurnoCaja::where('estado', 'Abierto')->first();
        if ($existente) {
            return response()->json([
                'ok' => false,
                'error' => 'Ya existe un turno de caja abierto (ID #' . $existente->id . ').',
            ], 422);
        }

        $data = $request->validate([
            'monto_inicial' => 'required|numeric|min:0',
        ]);

        $turno = TurnoCaja::create([
            'id_usuario' => $request->user()->id,
            'fecha_apertura' => now(),
            'monto_inicial' => round((float) $data['monto_inicial'], 2),
            'total_efectivo_esp' => 0.00,
            'total_digital_esp' => 0.00,
            'estado' => 'Abierto',
        ]);

        LogAuditoria::registrar(
            $request->user()->id,
            'turnos_caja',
            $turno->id,
            'INSERT',
            null,
            null,
            ['monto_inicial' => $turno->monto_inicial],
            'Apertura de turno de caja'
        );

        return response()->json(['ok' => true, 'data' => $turno->load('usuario')], 201);
    }

    public function cerrar(Request $request, int $id): JsonResponse
    {
        $turno = TurnoCaja::where('id', $id)->where('estado', 'Abierto')->firstOrFail();

        $data = $request->validate([
            'monto_efectivo_contado' => 'required|numeric|min:0',
        ]);

        $efectivoEsperadoTotal = round((float) $turno->monto_inicial + (float) $turno->total_efectivo_esp, 2);
        $contado = round((float) $data['monto_efectivo_contado'], 2);
        $diferencia = round($contado - $efectivoEsperadoTotal, 2);

        $turno->monto_efectivo_contado = $contado;
        $turno->diferencia = $diferencia;
        $turno->fecha_cierre = now();
        $turno->estado = 'Cerrado';
        $turno->save();

        LogAuditoria::registrar(
            $request->user()->id,
            'turnos_caja',
            $turno->id,
            'UPDATE',
            'estado',
            ['estado' => 'Abierto'],
            [
                'estado' => 'Cerrado',
                'efectivo_esperado' => $efectivoEsperadoTotal,
                'monto_efectivo_contado' => $contado,
                'total_digital_esp' => (float) $turno->total_digital_esp,
                'diferencia' => $diferencia,
            ],
            'Cierre y arqueo de turno de caja'
        );

        return response()->json(['ok' => true, 'data' => $turno]);
    }

    public function historial(): JsonResponse
    {
        $turnos = TurnoCaja::with('usuario')->orderByDesc('id')->limit(30)->get();
        return response()->json(['ok' => true, 'data' => $turnos]);
    }
}
