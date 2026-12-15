<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UsuarioController extends Controller
{
    public function index(): JsonResponse
    {
        $usuarios = Usuario::orderBy('id', 'asc')->get();
        return response()->json(['ok' => true, 'data' => $usuarios]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'username' => 'required|string|min:3|max:50|unique:usuarios,username',
            'rol' => 'required|in:Dueno,Administrador,Cajero',
            'password' => 'required_if:rol,Dueno,Administrador|nullable|string|min:6',
            'pin' => 'required_if:rol,Cajero|nullable|regex:/^[0-9]{4,8}$/',
        ]);

        $usuario = Usuario::create([
            'username' => $data['username'],
            'rol' => $data['rol'],
            'password' => !empty($data['password']) ? Hash::make($data['password']) : null,
            'pin' => !empty($data['pin']) ? Hash::make($data['pin']) : null,
            'activo' => true,
            'created_by' => $request->user()->id,
        ]);

        return response()->json(['ok' => true, 'data' => $usuario], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $usuario = Usuario::findOrFail($id);
        $data = $request->validate([
            'rol' => 'sometimes|in:Dueno,Administrador,Cajero',
            'password' => 'nullable|string|min:6',
            'pin' => 'nullable|regex:/^[0-9]{4,8}$/',
            'activo' => 'sometimes|boolean',
        ]);

        if (isset($data['rol'])) {
            $usuario->rol = $data['rol'];
        }
        if (!empty($data['password'])) {
            $usuario->password = Hash::make($data['password']);
        }
        if (!empty($data['pin'])) {
            $usuario->pin = Hash::make($data['pin']);
        }
        if (array_key_exists('activo', $data)) {
            $usuario->activo = (bool) $data['activo'];
        }
        $usuario->save();

        return response()->json(['ok' => true, 'data' => $usuario]);
    }

    public function toggleActivo(int $id): JsonResponse
    {
        $usuario = Usuario::findOrFail($id);
        $usuario->activo = !$usuario->activo;
        $usuario->save();

        return response()->json(['ok' => true, 'data' => $usuario]);
    }
}
