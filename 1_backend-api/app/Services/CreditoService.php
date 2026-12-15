<?php

namespace App\Services;

use App\Models\AbonoCredito;
use App\Models\Cliente;
use App\Models\LogAuditoria;
use App\Models\TurnoCaja;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CreditoService
{
    public function registrarAbono(array $payload, int $usuarioId): AbonoCredito
    {
        return DB::transaction(function () use ($payload, $usuarioId) {
            $turno = TurnoCaja::where('id', $payload['id_turno'])
                ->where('estado', 'Abierto')
                ->lockForUpdate()
                ->first();

            if (!$turno) {
                throw ValidationException::withMessages([
                    'id_turno' => ['Debe tener un turno de caja abierto para cobrar abonos.'],
                ]);
            }

            $cliente = Cliente::where('id', $payload['id_cliente'])
                ->lockForUpdate()
                ->firstOrFail();

            $monto = round((float) $payload['monto'], 2);
            $saldoAnterior = round((float) $cliente->saldo_deuda, 2);

            if ($monto <= 0 || $monto > $saldoAnterior) {
                throw ValidationException::withMessages([
                    'monto' => ["Monto inválido. La deuda vigente del cliente es S/ {$saldoAnterior}."],
                ]);
            }

            // Reduce deuda sin mover stock y suma ingreso real en la caja del día del pago
            $cliente->saldo_deuda = round($saldoAnterior - $monto, 2);
            $cliente->save();

            $abono = AbonoCredito::create([
                'id_cliente' => $cliente->id,
                'id_venta' => $payload['id_venta'] ?? null,
                'id_turno' => $turno->id,
                'fecha' => now(),
                'monto' => $monto,
                'metodo_pago' => $payload['metodo_pago'],
                'id_usuario' => $usuarioId,
                'observacion' => $payload['observacion'] ?? null,
            ]);

            if ($payload['metodo_pago'] === 'Efectivo') {
                $turno->total_efectivo_esp = round((float) $turno->total_efectivo_esp + $monto, 2);
            } else {
                $turno->total_digital_esp = round((float) $turno->total_digital_esp + $monto, 2);
            }
            $turno->save();

            LogAuditoria::registrar(
                idUsuario: $usuarioId,
                tabla: 'abonos_credito',
                idRegistro: $abono->id,
                accion: 'INSERT',
                campo: 'saldo_deuda',
                valorAnterior: ['saldo_deuda' => $saldoAnterior],
                valorNuevo: ['saldo_deuda' => (float) $cliente->saldo_deuda, 'abono' => $monto, 'metodo' => $payload['metodo_pago']],
                descripcion: "Abono de crédito cliente {$cliente->nombre_completo}"
            );

            return $abono->load('cliente');
        });
    }
}
