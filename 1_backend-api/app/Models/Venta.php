<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Venta extends Model
{
    protected $table = 'ventas';

    protected $fillable = [
        'id_turno', 'numero_boleta', 'fecha', 'subtotal', 'igv', 'total',
        'metodo_pago', 'estado', 'motivo_anulacion', 'fecha_anulacion',
        'id_usuario', 'id_cliente', 'id_usuario_anula',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'igv' => 'decimal:2',
        'total' => 'decimal:2',
        'fecha' => 'datetime',
        'fecha_anulacion' => 'datetime',
    ];

    public function detalles()
    {
        return $this->hasMany(DetalleVenta::class, 'id_venta');
    }

    public function pagos()
    {
        return $this->hasMany(VentaPago::class, 'id_venta');
    }

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario');
    }

    public function cliente()
    {
        return $this->belongsTo(Cliente::class, 'id_cliente');
    }
}
