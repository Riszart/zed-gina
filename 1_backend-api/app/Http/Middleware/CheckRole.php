<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (!$user || !$user->activo) {
            return response()->json([
                'ok' => false,
                'error' => 'Usuario no autenticado o dado de baja lógica.',
            ], 401);
        }

        if (!in_array($user->rol, $roles, true)) {
            return response()->json([
                'ok' => false,
                'error' => 'Acceso denegado (RBAC). Rol requerido: ' . implode(', ', $roles),
            ], 403);
        }

        return $next($request);
    }
}
