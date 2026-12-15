<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Cliente extends Model
{
    protected $table = 'clientes';

    protected $fillable = [
        'documento', 'nombre_completo', 'telefono', 'direccion',
        'limite_credito', 'saldo_deuda', 'apto_credito', 'activo',
    ];

    protected $casts = [
        'limite_credito' => 'decimal:2',
        'saldo_deuda' => 'decimal:2',
        'apto_credito' => 'boolean',
        'activo' => 'boolean',
    ];

    public function ventas()
    {
        return $this->hasMany(Venta::class, 'id_cliente');
    }

    public function abonos()
    {
        return $this->hasMany(AbonoCredito::class, 'id_cliente');
    }
}
