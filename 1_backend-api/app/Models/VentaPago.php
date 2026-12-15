<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class VentaPago extends Model
{
    protected $table = 'venta_pagos';

    protected $fillable = [
        'id_venta', 'metodo_pago', 'monto', 'monto_recibido',
        'vuelto', 'verificado_digital', 'referencia_operacion',
    ];

    protected $casts = [
        'monto' => 'decimal:2',
        'monto_recibido' => 'decimal:2',
        'vuelto' => 'decimal:2',
        'verificado_digital' => 'boolean',
    ];
}
