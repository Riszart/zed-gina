<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PedidoWebDetalle extends Model
{
    protected $table = 'pedido_web_detalles';

    protected $fillable = [
        'id_pedido_web', 'id_producto', 'id_presentacion',
        'cantidad', 'precio_unitario', 'subtotal', 'disponible_local',
    ];

    protected $casts = [
        'cantidad' => 'decimal:3',
        'precio_unitario' => 'decimal:2',
        'subtotal' => 'decimal:2',
        'disponible_local' => 'boolean',
    ];

    public function producto()
    {
        return $this->belongsTo(Producto::class, 'id_producto');
    }

    public function presentacion()
    {
        return $this->belongsTo(ProductoPresentacion::class, 'id_presentacion');
    }
}
