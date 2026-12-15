<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AbonoCredito extends Model
{
    protected $table = 'abonos_credito';

    protected $fillable = [
        'id_cliente', 'id_venta', 'id_turno', 'fecha',
        'monto', 'metodo_pago', 'id_usuario', 'observacion',
    ];

    protected $casts = [
        'monto' => 'decimal:2',
        'fecha' => 'datetime',
    ];

    public function cliente()
    {
        return $this->belongsTo(Cliente::class, 'id_cliente');
    }

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario');
    }
}
