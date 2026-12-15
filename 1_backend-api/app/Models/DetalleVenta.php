<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DetalleVenta extends Model
{
    protected $table = 'detalle_ventas';

    protected $fillable = [
        'id_venta', 'id_producto', 'id_presentacion', 'id_oferta',
        'cantidad', 'precio_unitario', 'costo_unitario_momento', 'subtotal',
    ];

    protected $casts = [
        'cantidad' => 'decimal:3',
        'precio_unitario' => 'decimal:2',
        'costo_unitario_momento' => 'decimal:2',
        'subtotal' => 'decimal:2',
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
