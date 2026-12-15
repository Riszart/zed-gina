<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AjusteInventario extends Model
{
    protected $table = 'ajustes_inventario';

    protected $fillable = [
        'id_producto', 'fecha', 'tipo', 'cantidad',
        'stock_resultante', 'motivo', 'id_usuario',
    ];

    protected $casts = [
        'cantidad' => 'decimal:3',
        'stock_resultante' => 'decimal:3',
        'fecha' => 'datetime',
    ];

    public function producto()
    {
        return $this->belongsTo(Producto::class, 'id_producto');
    }

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario');
    }
}
