<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class Usuario extends Authenticatable
{
    use HasApiTokens;

    protected $table = 'usuarios';

    protected $fillable = [
        'username', 'password', 'pin', 'rol', 'activo', 'created_by',
    ];

    protected $hidden = [
        'password', 'pin',
    ];

    protected $casts = [
        'activo' => 'boolean',
    ];

    public function creador()
    {
        return $this->belongsTo(Usuario::class, 'created_by');
    }
}
