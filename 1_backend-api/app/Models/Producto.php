<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Producto extends Model
{
    protected $table = 'productos';

    protected $fillable = [
        'codigo_barras', 'nombre', 'id_categoria', 'tipo_unidad',
        'precio_costo', 'precio_venta', 'stock', 'stock_minimo',
        'fecha_vencimiento', 'imagen_url', 'visible_web', 'activo',
    ];

    protected $casts = [
        'precio_costo' => 'decimal:2',
        'precio_venta' => 'decimal:2',
        'stock' => 'decimal:3',
        'stock_minimo' => 'decimal:3',
        'visible_web' => 'boolean',
        'activo' => 'boolean',
        'fecha_vencimiento' => 'date:Y-m-d',
    ];

    public function categoria()
    {
        return $this->belongsTo(Categoria::class, 'id_categoria');
    }

    public function presentaciones()
    {
        return $this->hasMany(ProductoPresentacion::class, 'id_producto')->where('activo', true);
    }

    public function lotes()
    {
        return $this->hasMany(ProductoLote::class, 'id_producto')->orderBy('fecha_vencimiento', 'asc');
    }

    public function ofertasVigentes()
    {
        $hoy = now()->toDateString();
        return $this->hasMany(Oferta::class, 'id_producto')
            ->where('activo', true)
            ->whereDate('fecha_inicio', '<=', $hoy)
            ->whereDate('fecha_fin', '>=', $hoy);
    }
}
