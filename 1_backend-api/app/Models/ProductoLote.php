<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProductoLote extends Model
{
    protected $table = 'producto_lotes';

    protected $fillable = [
        'id_producto', 'codigo_lote', 'cantidad_inicial', 'cantidad_disponible', 'fecha_vencimiento',
    ];

    protected $casts = [
        'cantidad_inicial' => 'decimal:3',
        'cantidad_disponible' => 'decimal:3',
        'fecha_vencimiento' => 'date:Y-m-d',
    ];

    public function producto()
    {
        return $this->belongsTo(Producto::class, 'id_producto');
    }
}
