<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Oferta extends Model
{
    protected $table = 'ofertas';

    protected $fillable = [
        'id_producto', 'creado_por', 'titulo', 'motivo',
        'cantidad_minima', 'precio_oferta', 'fecha_inicio', 'fecha_fin', 'activo',
    ];

    protected $casts = [
        'cantidad_minima' => 'decimal:3',
        'precio_oferta' => 'decimal:2',
        'fecha_inicio' => 'date:Y-m-d',
        'fecha_fin' => 'date:Y-m-d',
        'activo' => 'boolean',
    ];

    public function producto()
    {
        return $this->belongsTo(Producto::class, 'id_producto');
    }

    public function creador()
    {
        return $this->belongsTo(Usuario::class, 'creado_por');
    }
}
