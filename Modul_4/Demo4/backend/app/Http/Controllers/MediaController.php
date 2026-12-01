<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Models\Media;

class MediaController
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $media = Media::with('users')->get();

        return response()->json([
            'success' => true,
            'message' => 'Data media berhasil diambil.',
            'data' => $media,
        ], 200);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreMediaRequest $request)
    {
        $media = Media::create($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Data media berhasil ditambahkan.',
            'data' => $media,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $media = Media::with('users')->find($id);

        if (!$media) {
            return response()->json([
                'success' => false,
                'message' => 'Data media tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $media,
        ], 200);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateMediaRequest $request, string $id)
    {
        $media = Media::find($id);

        if (!$media) {
            return response()->json([
                'success' => false,
                'message' => 'Data media tidak ditemukan.',
            ], 404);
        }

        $media->update($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Data media berhasil diupdate.',
            'data' => $media,
        ], 200);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $media = Media::find($id);

        if (!$media) {
            return response()->json([
                'success' => false,
                'message' => 'Data media tidak ditemukan.',
            ], 404);
        }

        $media->delete();

        return response()->json([
            'success' => true,
            'message' => 'Data media berhasil dihapus.',
        ], 200);
    }
}

