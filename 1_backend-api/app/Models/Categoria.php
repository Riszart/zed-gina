<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Categoria extends Model
{
    protected $table = 'categorias';
    protected $fillable = ['unidad_negocio_id', 'nombre', 'activo'];
    protected $casts = ['activo' => 'boolean'];

    public function unidadNegocio()
    {
        return $this->belongsTo(UnidadNegocio::class, 'unidad_negocio_id');
    }

    public function productos()
    {
        return $this->hasMany(Producto::class, 'id_categoria');
    }
}
