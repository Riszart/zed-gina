<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PedidoWeb extends Model
{
    protected $table = 'pedidos_web';

    protected $fillable = [
        'codigo_pedido', 'cliente_nombre', 'cliente_telefono', 'cliente_direccion',
        'modalidad_entrega', 'metodo_pago_previsto', 'total',
        'pago_verificado', 'verificado_por', 'estado', 'fecha_pedido',
    ];

    protected $casts = [
        'total' => 'decimal:2',
        'pago_verificado' => 'boolean',
        'fecha_pedido' => 'datetime',
    ];

    public function detalles()
    {
        return $this->hasMany(PedidoWebDetalle::class, 'id_pedido_web');
    }

    public function verificador()
    {
        return $this->belongsTo(Usuario::class, 'verificado_por');
    }
}
