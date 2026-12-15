<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\LogAuditoria;
use App\Models\UnidadNegocio;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UnidadNegocioController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = UnidadNegocio::withCount('categorias')->orderBy('id');
        if (!$request->boolean('incluir_inactivos')) {
            $query->where('activo', true);
        }
        return response()->json(['ok' => true, 'data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nombre' => 'required|string|min:2|max:60|unique:unidades_negocio,nombre',
        ]);

        $nombre = trim($data['nombre']);

        // Solo crea el registro en la tabla `unidades_negocio` (Secciones / Áreas),
        // SIN crear registros automáticos en `categorias`.
        $unidad = UnidadNegocio::create([
            'nombre' => $nombre,
            'activo' => true,
        ]);

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'unidades_negocio',
            idRegistro: $unidad->id,
            accion: 'INSERT',
            campo: null,
            valorAnterior: null,
            valorNuevo: ['nombre' => $unidad->nombre, 'activo' => true],
            descripcion: "Nueva Área / Sección creada: {$unidad->nombre}"
        );

        return response()->json(['ok' => true, 'data' => $unidad->loadCount('categorias')], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $unidad = UnidadNegocio::findOrFail($id);
        $data = $request->validate([
            'nombre' => 'required|string|min:2|max:60|unique:unidades_negocio,nombre,' . $id,
        ]);

        $ant = $unidad->nombre;
        $unidad->nombre = trim($data['nombre']);
        $unidad->save();

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'unidades_negocio',
            idRegistro: $unidad->id,
            accion: 'UPDATE',
            campo: 'nombre',
            valorAnterior: ['nombre' => $ant],
            valorNuevo: ['nombre' => $unidad->nombre],
            descripcion: "Área / Sección renombrada de {$ant} a {$unidad->nombre}"
        );

        return response()->json(['ok' => true, 'data' => $unidad->loadCount('categorias')]);
    }

    public function toggleActivo(Request $request, int $id): JsonResponse
    {
        $unidad = UnidadNegocio::findOrFail($id);
        $ant = $unidad->activo;
        $unidad->activo = !$unidad->activo;
        $unidad->save();

        LogAuditoria::registrar(
            idUsuario: $request->user()->id,
            tabla: 'unidades_negocio',
            idRegistro: $unidad->id,
            accion: 'UPDATE',
            campo: 'activo',
            valorAnterior: ['activo' => $ant],
            valorNuevo: ['activo' => $unidad->activo],
            descripcion: "Estado de Área / Sección {$unidad->nombre} actualizado"
        );

        return response()->json(['ok' => true, 'data' => $unidad->loadCount('categorias')]);
    }
}
