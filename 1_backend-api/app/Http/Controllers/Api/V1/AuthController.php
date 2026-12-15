<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    private const MAX_ATTEMPTS = 3;
    private const LOCK_SECONDS = 300; // 5 minutos (RNF-06)

    public function setupStatus(): JsonResponse
    {
        $total = Usuario::count();
        return response()->json([
            'ok' => true,
            'requiere_asistente_inicial' => $total === 0,
        ]);
    }

    public function setupDueno(Request $request): JsonResponse
    {
        if (Usuario::count() > 0) {
            return response()->json([
                'ok' => false,
                'error' => 'El asistente inicial ya fue completado. Ya existe al menos un usuario.',
            ], 403);
        }

        $data = $request->validate([
            'username' => 'required|string|min:3|max:50|unique:usuarios,username',
            'password' => 'required|string|min:6|max:100',
        ]);

        $dueno = Usuario::create([
            'username' => $data['username'],
            'password' => Hash::make($data['password']),
            'pin' => null,
            'rol' => 'Dueno',
            'activo' => true,
            'created_by' => null,
        ]);

        $token = $dueno->createToken('auth_dueno')->plainTextToken;

        return response()->json([
            'ok' => true,
            'mensaje' => 'Dueño inicial registrado con éxito.',
            'token' => $token,
            'usuario' => $dueno,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $lockKey = 'login_lock:' . strtolower($data['username']);
        $attemptsKey = 'login_attempts:' . strtolower($data['username']);

        if (Cache::has($lockKey)) {
            return response()->json([
                'ok' => false,
                'error' => 'Cuenta bloqueada temporalmente por 3 intentos fallidos. Espere 5 minutos.',
            ], 429);
        }

        $user = Usuario::where('username', $data['username'])->first();

        if (
            !$user ||
            !$user->activo ||
            !in_array($user->rol, ['Dueno', 'Administrador'], true) ||
            !$user->password ||
            !Hash::check($data['password'], $user->password)
        ) {
            $attempts = (int) Cache::get($attemptsKey, 0) + 1;
            if ($attempts >= self::MAX_ATTEMPTS) {
                Cache::put($lockKey, true, self::LOCK_SECONDS);
                Cache::forget($attemptsKey);
                return response()->json([
                    'ok' => false,
                    'error' => 'Bloqueado tras 3 intentos fallidos. Intente nuevamente en 5 minutos.',
                ], 429);
            }
            Cache::put($attemptsKey, $attempts, self::LOCK_SECONDS);

            return response()->json([
                'ok' => false,
                'error' => 'Credenciales inválidas para Dueño/Administrador.',
                'intentos_restantes' => self::MAX_ATTEMPTS - $attempts,
            ], 401);
        }

        Cache::forget($attemptsKey);
        $token = $user->createToken('auth_' . strtolower($user->rol))->plainTextToken;

        return response()->json([
            'ok' => true,
            'token' => $token,
            'usuario' => $user,
        ]);
    }

    public function loginPin(Request $request): JsonResponse
    {
        $data = $request->validate([
            'username' => 'required|string',
            'pin' => 'required|string|regex:/^[0-9]{4,8}$/',
        ]);

        $lockKey = 'pin_lock:' . strtolower($data['username']);
        $attemptsKey = 'pin_attempts:' . strtolower($data['username']);

        if (Cache::has($lockKey)) {
            return response()->json([
                'ok' => false,
                'error' => 'PIN bloqueado tras 3 intentos fallidos. Espere 5 minutos.',
            ], 429);
        }

        $user = Usuario::where('username', $data['username'])->first();

        if (
            !$user ||
            !$user->activo ||
            $user->rol !== 'Cajero' ||
            !$user->pin ||
            !Hash::check($data['pin'], $user->pin)
        ) {
            $attempts = (int) Cache::get($attemptsKey, 0) + 1;
            if ($attempts >= self::MAX_ATTEMPTS) {
                Cache::put($lockKey, true, self::LOCK_SECONDS);
                Cache::forget($attemptsKey);
                return response()->json([
                    'ok' => false,
                    'error' => 'PIN bloqueado por 5 minutos tras 3 intentos fallidos.',
                ], 429);
            }
            Cache::put($attemptsKey, $attempts, self::LOCK_SECONDS);

            return response()->json([
                'ok' => false,
                'error' => 'Usuario o PIN de cajero incorrecto.',
                'intentos_restantes' => self::MAX_ATTEMPTS - $attempts,
            ], 401);
        }

        Cache::forget($attemptsKey);
        $token = $user->createToken('auth_cajero_pin')->plainTextToken;

        return response()->json([
            'ok' => true,
            'token' => $token,
            'usuario' => $user,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'usuario' => $request->user(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();
        return response()->json(['ok' => true, 'mensaje' => 'Sesión cerrada.']);
    }
}
