<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * Admin Panel - registrasi akun creator & pengelolaan role user/creator.
 * Dilindungi middleware: auth:api + role:admin
 */
class AdminController extends Controller
{
    // GET /api/admin/users
    public function index()
    {
        $users = User::query()
            ->select(['id', 'name', 'email', 'role', 'created_at'])
            ->latest()
            ->orderByDesc('id')
            ->get();

        return response()->json(['data' => $users]);
    }

    // POST /api/admin/creators
    public function registerCreator(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email',
            'password' => 'required|string|min:8',
        ], [
            'name.required' => 'Nama wajib diisi',
            'email.required' => 'Email wajib diisi',
            'email.email' => 'Format email tidak valid',
            'email.unique' => 'Email sudah terdaftar',
            'password.required' => 'Password wajib diisi',
            'password.min' => 'Password minimal 8 karakter',
        ]);

        $creator = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => User::ROLE_CREATOR,
        ]);

        return response()->json([
            'message' => 'Akun creator berhasil didaftarkan',
            'user' => $creator,
        ], 201);
    }

    // PATCH /api/admin/users/{user}/role
    public function updateRole(Request $request, User $user)
    {
        if ($user->id === auth('api')->id() || $user->role === User::ROLE_ADMIN) {
            return response()->json([
                'message' => 'Forbidden. Role akun admin tidak dapat diubah.',
            ], 403);
        }

        $validated = $request->validate([
            'role' => 'required|in:user,creator',
        ], [
            'role.required' => 'Role wajib dipilih',
            'role.in' => 'Role hanya boleh user atau creator',
        ]);

        $user->update(['role' => $validated['role']]);

        return response()->json([
            'message' => 'Role pengguna berhasil diperbarui',
            'user' => $user->fresh(),
        ]);
    }

    // DELETE /api/admin/users/{user}
    public function destroy(User $user)
    {
        if ($user->id === auth('api')->id() || $user->role === User::ROLE_ADMIN) {
            return response()->json([
                'message' => 'Forbidden. Akun admin tidak dapat dihapus.',
            ], 403);
        }

        $posterPaths = $user->films()->whereNotNull('poster_path')->pluck('poster_path')->all();
        $user->delete();

        if ($posterPaths) {
            Storage::disk('public')->delete($posterPaths);
        }

        return response()->json(['message' => 'Pengguna berhasil dihapus']);
    }
}
