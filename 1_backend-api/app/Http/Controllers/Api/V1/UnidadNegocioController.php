<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Categoria;
use App\Models\LogAuditoria;
use App\Models\UnidadNegocio;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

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

        $unidad = DB::transaction(function () use ($nombre, $request) {
            $u = UnidadNegocio::create([
                'nombre' => $nombre,
                'activo' => true,
            ]);

            // Crea automáticamente una categoría base para poder asignar productos de inmediato
            if (!Categoria::where('nombre', $nombre)->exists()) {
                Categoria::create([
                    'unidad_negocio_id' => $u->id,
                    'nombre' => $nombre,
                    'activo' => true,
                ]);
            }

            LogAuditoria::registrar(
                idUsuario: $request->user()->id,
                tabla: 'unidades_negocio',
                idRegistro: $u->id,
                accion: 'INSERT',
                campo: null,
                valorAnterior: null,
                valorNuevo: ['nombre' => $u->nombre, 'activo' => true],
                descripcion: "Nueva sección creada: {$u->nombre} (sincronizada en Caja y Web)"
            );

            return $u->loadCount('categorias');
        });

        return response()->json(['ok' => true, 'data' => $unidad], 201);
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
            descripcion: "Sección renombrada de {$ant} a {$unidad->nombre}"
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
            descripcion: "Estado de sección {$unidad->nombre} actualizado"
        );

        return response()->json(['ok' => true, 'data' => $unidad->loadCount('categorias')]);
    }
}
