<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use LogicException;

class LogAuditoria extends Model
{
    protected $table = 'log_auditoria';
    public $timestamps = false;

    protected $fillable = [
        'fecha_hora', 'id_usuario', 'tabla', 'id_registro',
        'accion', 'campo', 'valor_anterior', 'valor_nuevo', 'descripcion',
    ];

    protected $casts = [
        'fecha_hora' => 'datetime',
        'valor_anterior' => 'array',
        'valor_nuevo' => 'array',
    ];

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario');
    }

    public function update(array $attributes = [], array $options = [])
    {
        throw new LogicException('log_auditoria es estrictamente inmutable (RN-08). Prohibido UPDATE.');
    }

    public function delete()
    {
        throw new LogicException('log_auditoria es estrictamente inmutable (RN-08). Prohibido DELETE.');
    }

    public static function registrar(
        ?int $idUsuario,
        string $tabla,
        ?int $idRegistro,
        string $accion,
        ?string $campo = null,
        mixed $valorAnterior = null,
        mixed $valorNuevo = null,
        ?string $descripcion = null
    ): self {
        return self::create([
            'fecha_hora' => now(),
            'id_usuario' => $idUsuario,
            'tabla' => $tabla,
            'id_registro' => $idRegistro,
            'accion' => $accion,
            'campo' => $campo,
            'valor_anterior' => $valorAnterior,
            'valor_nuevo' => $valorNuevo,
            'descripcion' => $descripcion,
        ]);
    }
}
