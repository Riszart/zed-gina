<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Categoria;
use App\Models\LogAuditoria;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoriaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Categoria::with('unidadNegocio')->withCount('productos')->orderBy('nombre');
        if (!$request->boolean('incluir_inactivos')) {
            $query->where('activo', true);
        }
        return response()->json(['ok' => true, 'data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'unidad_negocio_id' => 'required|integer|exists:unidades_negocio,id',
            'nombre' => 'required|string|min:2|max:60|unique:categorias,nombre',
        ]);

        $cat = Categoria::create([
            'unidad_negocio_id' => $data['unidad_negocio_id'],
            'nombre' => trim($data['nombre']),
            'activo' => true,
        ]);

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'categorias',
            idRegistro: $cat->id,
            accion: 'INSERT',
            campo: null,
            valorAnterior: null,
            valorNuevo: ['nombre' => $cat->nombre, 'unidad_negocio_id' => $cat->unidad_negocio_id],
            descripcion: "Categoría creada: {$cat->nombre}"
        );

        return response()->json(['ok' => true, 'data' => $cat->load('unidadNegocio')], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $cat = Categoria::findOrFail($id);
        $data = $request->validate([
            'unidad_negocio_id' => 'sometimes|integer|exists:unidades_negocio,id',
            'nombre' => 'sometimes|string|min:2|max:60|unique:categorias,nombre,' . $id,
            'activo' => 'sometimes|boolean',
        ]);

        $ant = ['nombre' => $cat->nombre, 'unidad_negocio_id' => $cat->unidad_negocio_id, 'activo' => $cat->activo];
        $cat->fill($data);
        $cat->save();

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'categorias',
            idRegistro: $cat->id,
            accion: 'UPDATE',
            campo: 'nombre',
            valorAnterior: $ant,
            valorNuevo: ['nombre' => $cat->nombre, 'unidad_negocio_id' => $cat->unidad_negocio_id, 'activo' => $cat->activo],
            descripcion: "Categoría actualizada: {$cat->nombre}"
        );

        return response()->json(['ok' => true, 'data' => $cat->load('unidadNegocio')]);
    }

    public function toggleActivo(Request $request, int $id): JsonResponse
    {
        $cat = Categoria::findOrFail($id);
        $ant = $cat->activo;
        $cat->activo = !$cat->activo;
        $cat->save();

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'categorias',
            idRegistro: $cat->id,
            accion: 'UPDATE',
            campo: 'activo',
            valorAnterior: ['activo' => $ant],
            valorNuevo: ['activo' => $cat->activo],
            descripcion: "Estado de categoría {$cat->nombre} actualizado"
        );

        return response()->json(['ok' => true, 'data' => $cat->load('unidadNegocio')]);
    }
}
