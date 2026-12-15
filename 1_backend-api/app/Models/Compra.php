<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Compra extends Model
{
    protected $table = 'compras';

    protected $fillable = [
        'numero_comprobante', 'fecha', 'fecha_entrega',
        'metodo_pago', 'total', 'id_proveedor', 'id_usuario',
    ];

    protected $casts = [
        'total' => 'decimal:2',
        'fecha' => 'datetime',
        'fecha_entrega' => 'date:Y-m-d',
    ];

    public function proveedor()
    {
        return $this->belongsTo(Proveedor::class, 'id_proveedor');
    }

    public function detalles()
    {
        return $this->hasMany(DetalleCompra::class, 'id_compra');
    }
}
