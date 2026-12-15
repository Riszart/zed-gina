<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Producto;
use App\Models\ProductoLote;
use App\Models\ProductoPresentacion;
use App\Models\UnidadNegocio;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Producto::with(['categoria.unidadNegocio', 'presentaciones', 'ofertasVigentes']);

        if (!$request->boolean('incluir_inactivos')) {
            $query->where('activo', true);
        }

        if ($search = $request->query('q')) {
            $query->where(function ($q) use ($search) {
                $q->where('nombre', 'LIKE', "%{$search}%")
                  ->orWhere('codigo_barras', 'LIKE', "%{$search}%");
            });
        }

        if ($unidadId = $request->query('unidad_negocio_id')) {
            $query->whereHas('categoria', fn ($q) => $q->where('unidad_negocio_id', $unidadId));
        }

        $productos = $query->orderBy('nombre')->get();
        return response()->json(['ok' => true, 'data' => $productos]);
    }

    public function unidadesCategorias(): JsonResponse
    {
        $unidades = UnidadNegocio::with(['categorias' => fn ($q) => $q->where('activo', true)])
            ->where('activo', true)
            ->get();

        return response()->json(['ok' => true, 'data' => $unidades]);
    }

    public function uploadImagen(Request $request): JsonResponse
    {
        $request->validate([
            'imagen' => 'required|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $file = $request->file('imagen');
        $destDir = public_path('uploads/productos');
        if (!is_dir($destDir)) {
            mkdir($destDir, 0755, true);
        }

        $filename = 'prod_' . time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
        $file->move($destDir, $filename);

        $baseHost = rtrim($request->getSchemeAndHttpHost(), '/');
        if (filter_var(env('FORCE_HTTPS', false), FILTER_VALIDATE_BOOLEAN) || str_starts_with((string) config('app.url'), 'https://')) {
            $baseHost = preg_replace('#^http://#i', 'https://', $baseHost);
        }
        $url = $baseHost . '/uploads/productos/' . $filename;

        return response()->json([
            'ok' => true,
            'url' => $url,
        ], 201);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'codigo_barras' => 'nullable|string|max:50|unique:productos,codigo_barras',
            'nombre' => 'required|string|max:120',
            'id_categoria' => 'required|exists:categorias,id',
            'tipo_unidad' => 'required|in:Unidad,Kilogramo',
            'precio_costo' => 'required|numeric|min:0',
            'precio_venta' => 'required|numeric|min:0',
            'stock' => 'required|numeric|min:0',
            'stock_minimo' => 'required|numeric|min:0',
            'fecha_vencimiento' => 'nullable|date',
            'imagen_url' => 'nullable|string|max:500',
            'visible_web' => 'boolean',
        ]);

        $producto = Producto::create($data);
        return response()->json(['ok' => true, 'data' => $producto->load('categoria', 'presentaciones')], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $producto = Producto::findOrFail($id);
        $data = $request->validate([
            'codigo_barras' => 'nullable|string|max:50|unique:productos,codigo_barras,' . $id,
            'nombre' => 'sometimes|string|max:120',
            'id_categoria' => 'sometimes|exists:categorias,id',
            'tipo_unidad' => 'sometimes|in:Unidad,Kilogramo',
            'precio_costo' => 'sometimes|numeric|min:0',
            'precio_venta' => 'sometimes|numeric|min:0',
            'stock' => 'sometimes|numeric|min:0',
            'stock_minimo' => 'sometimes|numeric|min:0',
            'fecha_vencimiento' => 'nullable|date',
            'imagen_url' => 'nullable|string|max:500',
            'visible_web' => 'sometimes|boolean',
            'activo' => 'sometimes|boolean',
        ]);

        $producto->fill($data);
        $producto->save();

        return response()->json(['ok' => true, 'data' => $producto->load('categoria', 'presentaciones')]);
    }

    public function toggleActivo(int $id): JsonResponse
    {
        $producto = Producto::findOrFail($id);
        $producto->activo = !$producto->activo;
        $producto->save();
        return response()->json(['ok' => true, 'data' => $producto]);
    }

    public function storePresentacion(Request $request, int $id): JsonResponse
    {
        $producto = Producto::findOrFail($id);
        $data = $request->validate([
            'nombre_presentacion' => 'required|string|max:60',
            'factor_unidades' => 'required|numeric|gt:0',
            'precio_venta' => 'required|numeric|gt:0',
        ]);

        $pres = ProductoPresentacion::create([
            'id_producto' => $producto->id,
            'nombre_presentacion' => $data['nombre_presentacion'],
            'factor_unidades' => $data['factor_unidades'],
            'precio_venta' => $data['precio_venta'],
            'activo' => true,
        ]);

        return response()->json(['ok' => true, 'data' => $pres], 201);
    }

    public function storeLote(Request $request, int $id): JsonResponse
    {
        $producto = Producto::findOrFail($id);
        $data = $request->validate([
            'codigo_lote' => 'nullable|string|max:60',
            'cantidad_inicial' => 'required|numeric|gt:0',
            'fecha_vencimiento' => 'required|date',
        ]);

        $lote = ProductoLote::create([
            'id_producto' => $producto->id,
            'codigo_lote' => $data['codigo_lote'] ?? ('L-' . now()->format('ymdHis')),
            'cantidad_inicial' => $data['cantidad_inicial'],
            'cantidad_disponible' => $data['cantidad_inicial'],
            'fecha_vencimiento' => $data['fecha_vencimiento'],
        ]);

        return response()->json(['ok' => true, 'data' => $lote], 201);
    }

    public function alertas(): JsonResponse
    {
        $limiteFefo = now()->addDays(15)->toDateString();

        $stockBajo = Producto::where('activo', true)
            ->whereColumn('stock', '<=', 'stock_minimo')
            ->orderBy('stock', 'asc')
            ->get();

        $lotesPorVencer = ProductoLote::with('producto')
            ->where('cantidad_disponible', '>', 0)
            ->whereNotNull('fecha_vencimiento')
            ->whereDate('fecha_vencimiento', '<=', $limiteFefo)
            ->orderBy('fecha_vencimiento', 'asc')
            ->get();

        return response()->json([
            'ok' => true,
            'stock_bajo' => $stockBajo,
            'lotes_fefo_15_dias' => $lotesPorVencer,
        ]);
    }
}
