<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Proveedor extends Model
{
    protected $table = 'proveedores';

    protected $fillable = [
        'nombre_empresa', 'contacto', 'telefono',
        'canal_pedido', 'dia_visita_reparto', 'activo',
    ];

    protected $casts = ['activo' => 'boolean'];
}
