<?php

namespace App\Http\Controllers;

use App\Models\Media;
use App\Models\User;
use Illuminate\Http\Request;

class UserMediaController
{
    /**
     * GET /api/users/{user}/media
     * Mengambil daftar media milik user tertentu menggunakan eager loading.
     */
    public function index(string $userId)
    {
        $user = User::with('media')->find($userId);

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'User tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Data media milik user berhasil diambil.',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                ],
                'total_media' => $user->media->count(),
                'media' => $user->media,
            ],
        ], 200);
    }

    /**
     * POST /api/users/{user}/media/attach
     * Menghubungkan satu atau lebih media ke user (Many-to-Many attach).
     */
    public function attach(Request $request, string $userId)
    {
        $user = User::find($userId);

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'User tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'media_id' => 'required_without:media_ids|integer|exists:media,id',
            'media_ids' => 'required_without:media_id|array|min:1',
            'media_ids.*' => 'integer|exists:media,id',
        ], [
            'media_id.required_without' => 'media_id atau media_ids wajib diisi.',
            'media_id.integer' => 'media_id harus berupa angka.',
            'media_id.exists' => 'Media tidak ditemukan.',
            'media_ids.required_without' => 'media_id atau media_ids wajib diisi.',
            'media_ids.array' => 'media_ids harus berupa array.',
            'media_ids.*.integer' => 'Setiap item media_ids harus berupa angka.',
            'media_ids.*.exists' => 'Salah satu media tidak ditemukan.',
        ]);

        $mediaIds = [];
        if (isset($validated['media_id'])) {
            $mediaIds[] = (int) $validated['media_id'];
        }
        if (!empty($validated['media_ids'])) {
            $mediaIds = array_merge($mediaIds, array_map('intval', $validated['media_ids']));
        }
        $mediaIds = array_values(array_unique($mediaIds));

        $existingIds = $user->media()
            ->whereIn('media.id', $mediaIds)
            ->pluck('media.id')
            ->all();

        $newIds = array_values(array_diff($mediaIds, $existingIds));

        if (empty($newIds)) {
            return response()->json([
                'success' => false,
                'message' => 'Media sudah terhubung dengan user ini.',
                'data' => $user->load('media'),
            ], 409);
        }

        $user->media()->attach($newIds);
        $user->load('media');

        return response()->json([
            'success' => true,
            'message' => 'Media berhasil dihubungkan (attach) ke user.',
            'attached_media_ids' => $newIds,
            'data' => $user,
        ], 201);
    }

    /**
     * DELETE /api/users/{user}/media/detach (via JSON body media_id / media_ids)
     * DELETE /api/users/{user}/media/{media} (via URL parameter)
     * Melepas satu atau lebih media dari user (Many-to-Many detach).
     */
    public function detach(Request $request, string $userId, ?string $mediaId = null)
    {
        $user = User::find($userId);

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'User tidak ditemukan.',
            ], 404);
        }

        if ($mediaId !== null) {
            if (!ctype_digit($mediaId) || !Media::whereKey((int) $mediaId)->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Media tidak ditemukan.',
                ], 404);
            }
            $mediaIds = [(int) $mediaId];
        } else {
            $validated = $request->validate([
                'media_id' => 'required_without:media_ids|integer|exists:media,id',
                'media_ids' => 'required_without:media_id|array|min:1',
                'media_ids.*' => 'integer|exists:media,id',
            ], [
                'media_id.required_without' => 'media_id atau media_ids wajib diisi.',
                'media_id.integer' => 'media_id harus berupa angka.',
                'media_id.exists' => 'Media tidak ditemukan.',
                'media_ids.required_without' => 'media_id atau media_ids wajib diisi.',
                'media_ids.array' => 'media_ids harus berupa array.',
                'media_ids.*.integer' => 'Setiap item media_ids harus berupa angka.',
                'media_ids.*.exists' => 'Salah satu media tidak ditemukan.',
            ]);

            $mediaIds = [];
            if (isset($validated['media_id'])) {
                $mediaIds[] = (int) $validated['media_id'];
            }
            if (!empty($validated['media_ids'])) {
                $mediaIds = array_merge($mediaIds, array_map('intval', $validated['media_ids']));
            }
            $mediaIds = array_values(array_unique($mediaIds));
        }

        $attachedIds = $user->media()
            ->whereIn('media.id', $mediaIds)
            ->pluck('media.id')
            ->all();

        if (empty($attachedIds)) {
            return response()->json([
                'success' => false,
                'message' => 'Media tidak terhubung dengan user ini.',
            ], 404);
        }

        $user->media()->detach($attachedIds);
        $user->load('media');

        return response()->json([
            'success' => true,
            'message' => 'Media berhasil dilepas (detach) dari user.',
            'detached_media_ids' => $attachedIds,
            'data' => $user,
        ], 200);
    }
}
