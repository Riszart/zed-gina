<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TurnoCaja extends Model
{
    protected $table = 'turnos_caja';

    protected $fillable = [
        'id_usuario', 'fecha_apertura', 'fecha_cierre', 'monto_inicial',
        'total_efectivo_esp', 'total_digital_esp', 'monto_efectivo_contado',
        'diferencia', 'estado',
    ];

    protected $casts = [
        'monto_inicial' => 'decimal:2',
        'total_efectivo_esp' => 'decimal:2',
        'total_digital_esp' => 'decimal:2',
        'monto_efectivo_contado' => 'decimal:2',
        'diferencia' => 'decimal:2',
        'fecha_apertura' => 'datetime',
        'fecha_cierre' => 'datetime',
    ];

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario');
    }
}
