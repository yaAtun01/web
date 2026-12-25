<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Middleware otorisasi berbasis role.
 * Pemakaian: ->middleware('role:creator') atau 'role:user,creator'
 */
class RoleMiddleware
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = auth('api')->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthenticated. Silakan login terlebih dahulu.'], 401);
        }

        if (!$user->hasRole(...$roles)) {
            return response()->json([
                'message' => 'Forbidden. Fitur ini hanya untuk role: ' . implode(', ', $roles),
                'your_role' => $user->role,
            ], 403);
        }

        return $next($request);
    }
}
