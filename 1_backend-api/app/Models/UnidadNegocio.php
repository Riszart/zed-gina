<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UnidadNegocio extends Model
{
    protected $table = 'unidades_negocio';
    protected $fillable = ['nombre', 'activo'];
    protected $casts = ['activo' => 'boolean'];

    public function categorias()
    {
        return $this->hasMany(Categoria::class, 'unidad_negocio_id');
    }
}
