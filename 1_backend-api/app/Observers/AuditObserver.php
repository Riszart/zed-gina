<?php

namespace App\Observers;

use App\Models\LogAuditoria;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

class AuditObserver
{
    private const SENSITIVE = ['password', 'pin', 'updated_at', 'created_at'];

    public function created(Model $model): void
    {
        $datos = $this->sanitize($model->getAttributes());

        LogAuditoria::registrar(
            idUsuario: Auth::id(),
            tabla: $model->getTable(),
            idRegistro: (int) $model->getKey(),
            accion: 'INSERT',
            campo: null,
            valorAnterior: null,
            valorNuevo: $datos,
            descripcion: 'Registro creado en ' . $model->getTable()
        );
    }

    public function updated(Model $model): void
    {
        $changes = $model->getChanges();
        $dirty = [];
        $original = [];

        foreach ($changes as $field => $newValue) {
            if (in_array($field, self::SENSITIVE, true)) {
                if (in_array($field, ['password', 'pin'], true)) {
                    $original[$field] = '***';
                    $dirty[$field] = '*** (actualizado)';
                }
                continue;
            }
            $original[$field] = $model->getOriginal($field);
            $dirty[$field] = $newValue;
        }

        if (empty($dirty)) {
            return;
        }

        $campoResumen = count($dirty) === 1 ? array_key_first($dirty) : 'multiple';

        LogAuditoria::registrar(
            idUsuario: Auth::id(),
            tabla: $model->getTable(),
            idRegistro: (int) $model->getKey(),
            accion: 'UPDATE',
            campo: $campoResumen,
            valorAnterior: $original,
            valorNuevo: $dirty,
            descripcion: 'Actualización en ' . $model->getTable()
        );
    }

    private function sanitize(array $data): array
    {
        foreach (['password', 'pin'] as $secret) {
            if (array_key_exists($secret, $data) && $data[$secret] !== null) {
                $data[$secret] = '***';
            }
        }
        return $data;
    }
}
