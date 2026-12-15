<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProductoPresentacion extends Model
{
    protected $table = 'producto_presentaciones';

    protected $fillable = [
        'id_producto', 'nombre_presentacion', 'factor_unidades', 'precio_venta', 'activo',
    ];

    protected $casts = [
        'factor_unidades' => 'decimal:3',
        'precio_venta' => 'decimal:2',
        'activo' => 'boolean',
    ];

    public function producto()
    {
        return $this->belongsTo(Producto::class, 'id_producto');
    }
}
