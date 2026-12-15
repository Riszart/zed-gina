<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AjusteInventario;
use App\Models\Compra;
use App\Models\LogAuditoria;
use App\Models\Oferta;
use App\Models\Producto;
use App\Models\Proveedor;
use App\Services\InventarioService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OfertaCompraController extends Controller
{
    public function __construct(private readonly InventarioService $inventarioService) {}

    public function ofertas(): JsonResponse
    {
        $ofertas = Oferta::with(['producto.categoria.unidadNegocio', 'creador'])
            ->orderByDesc('id')
            ->get();
        return response()->json(['ok' => true, 'data' => $ofertas]);
    }

    public function storeOferta(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id_producto' => 'required|exists:productos,id',
            'titulo' => 'required|string|max:120',
            'motivo' => 'required|in:VENCIMIENTO,TEMPORADA,MAYORISTA',
            'cantidad_minima' => 'required|numeric|gt:0',
            'precio_oferta' => 'required|numeric|gt:0',
            'fecha_inicio' => 'required|date',
            'fecha_fin' => 'required|date|after_or_equal:fecha_inicio',
        ]);

        $data['creado_por'] = $request->user()->id;
        $data['activo'] = true;

        $oferta = Oferta::create($data);
        return response()->json(['ok' => true, 'data' => $oferta->load('producto')], 201);
    }

    public function storeOfertasMasivas(Request $request): JsonResponse
    {
        $data = $request->validate([
            'alcance' => 'required|in:PRODUCTOS,CATEGORIA,UNIDAD,TODOS',
            'productos_ids' => 'required_if:alcance,PRODUCTOS|array',
            'productos_ids.*' => 'integer|exists:productos,id',
            'id_categoria' => 'required_if:alcance,CATEGORIA|nullable|integer|exists:categorias,id',
            'unidad_negocio_id' => 'required_if:alcance,UNIDAD|nullable|integer|exists:unidades_negocio,id',
            'titulo' => 'required|string|max:120',
            'motivo' => 'required|in:VENCIMIENTO,TEMPORADA,MAYORISTA',
            'tipo_descuento' => 'required|in:PORCENTAJE,PRECIO_FIJO',
            'valor_descuento' => 'required|numeric|gt:0',
            'cantidad_minima' => 'required|numeric|gt:0',
            'fecha_inicio' => 'required|date',
            'fecha_fin' => 'required|date|after_or_equal:fecha_inicio',
        ]);

        if ($data['tipo_descuento'] === 'PORCENTAJE' && (float) $data['valor_descuento'] >= 100) {
            return response()->json([
                'ok' => false,
                'error' => 'El porcentaje de descuento debe ser menor a 100%.',
            ], 422);
        }

        $query = Producto::where('activo', true);
        if ($data['alcance'] === 'PRODUCTOS') {
            $query->whereIn('id', $data['productos_ids']);
        } elseif ($data['alcance'] === 'CATEGORIA') {
            $query->where('id_categoria', $data['id_categoria']);
        } elseif ($data['alcance'] === 'UNIDAD') {
            $query->whereHas('categoria', fn ($q) => $q->where('unidad_negocio_id', $data['unidad_negocio_id']));
        }

        $productos = $query->get();
        if ($productos->isEmpty()) {
            return response()->json([
                'ok' => false,
                'error' => 'No se encontraron productos activos para el alcance seleccionado.',
            ], 422);
        }

        $creadas = DB::transaction(function () use ($productos, $data, $request) {
            $lista = [];
            foreach ($productos as $prod) {
                $precioOferta = $data['tipo_descuento'] === 'PORCENTAJE'
                    ? max(0.10, round((float) $prod->precio_venta * (1 - ((float) $data['valor_descuento'] / 100)), 2))
                    : round((float) $data['valor_descuento'], 2);

                $oferta = Oferta::create([
                    'id_producto' => $prod->id,
                    'creado_por' => $request->user()->id,
                    'titulo' => $data['titulo'],
                    'motivo' => $data['motivo'],
                    'cantidad_minima' => $data['cantidad_minima'],
                    'precio_oferta' => $precioOferta,
                    'fecha_inicio' => $data['fecha_inicio'],
                    'fecha_fin' => $data['fecha_fin'],
                    'activo' => true,
                ]);
                $lista[] = $oferta;
            }

            LogAuditoria::registrar(
                idUsuario: $request->user()->id,
                tabla: 'ofertas',
                idRegistro: null,
                accion: 'INSERT',
                campo: 'campana_masiva',
                valorAnterior: null,
                valorNuevo: [
                    'titulo' => $data['titulo'],
                    'alcance' => $data['alcance'],
                    'tipo_descuento' => $data['tipo_descuento'],
                    'valor_descuento' => (float) $data['valor_descuento'],
                    'productos_afectados' => count($lista),
                ],
                descripcion: "Campaña masiva '{$data['titulo']}' aplicada a " . count($lista) . " productos"
            );

            return $lista;
        });

        return response()->json([
            'ok' => true,
            'cantidad_creadas' => count($creadas),
            'mensaje' => 'Se aplicó la oferta a ' . count($creadas) . ' productos.',
        ], 201);
    }

    public function toggleOferta(int $id): JsonResponse
    {
        $oferta = Oferta::findOrFail($id);
        $oferta->activo = !$oferta->activo;
        $oferta->save();
        return response()->json(['ok' => true, 'data' => $oferta]);
    }

    public function proveedores(Request $request): JsonResponse
    {
        $query = Proveedor::orderBy('nombre_empresa');
        if (!$request->boolean('incluir_inactivos')) {
            $query->where('activo', true);
        }
        return response()->json([
            'ok' => true,
            'data' => $query->get(),
        ]);
    }

    public function storeProveedor(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nombre_empresa' => 'required|string|max:100',
            'contacto' => 'nullable|string|max:100',
            'telefono' => 'nullable|string|max:20',
            'canal_pedido' => 'required|in:VISITADOR,APP_B2B,MAYORISTA',
            'dia_visita_reparto' => 'nullable|string|max:50',
        ]);

        $prov = Proveedor::create($data);
        return response()->json(['ok' => true, 'data' => $prov], 201);
    }

    public function updateProveedor(Request $request, int $id): JsonResponse
    {
        $prov = Proveedor::findOrFail($id);
        $data = $request->validate([
            'nombre_empresa' => 'sometimes|string|max:100',
            'contacto' => 'nullable|string|max:100',
            'telefono' => 'nullable|string|max:20',
            'canal_pedido' => 'sometimes|in:VISITADOR,APP_B2B,MAYORISTA',
            'dia_visita_reparto' => 'nullable|string|max:50',
            'activo' => 'sometimes|boolean',
        ]);
        $prov->fill($data);
        $prov->save();
        return response()->json(['ok' => true, 'data' => $prov]);
    }

    public function toggleProveedor(int $id): JsonResponse
    {
        $prov = Proveedor::findOrFail($id);
        $prov->activo = !$prov->activo;
        $prov->save();
        return response()->json(['ok' => true, 'data' => $prov]);
    }

    public function compras(): JsonResponse
    {
        $compras = Compra::with(['proveedor', 'detalles.producto'])->orderByDesc('id')->limit(60)->get();
        return response()->json(['ok' => true, 'data' => $compras]);
    }

    public function storeCompra(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id_proveedor' => 'required|exists:proveedores,id',
            'numero_comprobante' => 'nullable|string|max:50',
            'fecha_entrega' => 'nullable|date',
            'metodo_pago' => 'required|in:Efectivo,Billetera Digital,Crédito',
            'items' => 'required|array|min:1',
            'items.*.id_producto' => 'required|exists:productos,id',
            'items.*.cantidad' => 'required|numeric|gt:0',
            'items.*.costo_unitario' => 'required|numeric|gt:0',
            'items.*.fecha_vencimiento' => 'nullable|date',
            'items.*.codigo_lote' => 'nullable|string|max:60',
        ]);

        $compra = $this->inventarioService->registrarCompra($data, $request->user()->id);
        return response()->json(['ok' => true, 'data' => $compra], 201);
    }

    public function ajustes(): JsonResponse
    {
        $ajustes = AjusteInventario::with(['producto', 'usuario'])->orderByDesc('id')->limit(60)->get();
        return response()->json(['ok' => true, 'data' => $ajustes]);
    }

    public function storeAjuste(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id_producto' => 'required|exists:productos,id',
            'tipo' => 'required|in:Merma,Daño,Vencimiento,Conteo físico,Otro',
            'cantidad' => 'required|numeric|not_in:0',
            'motivo' => 'required|string|min:4|max:150',
        ]);

        $ajuste = $this->inventarioService->registrarAjuste($data, $request->user()->id);
        return response()->json(['ok' => true, 'data' => $ajuste], 201);
    }
}
