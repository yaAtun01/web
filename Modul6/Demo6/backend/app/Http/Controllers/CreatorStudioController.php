<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreFilmRequest;
use App\Http\Resources\FilmResource;
use App\Models\Film;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Creator Studio - CRUD film milik creator yang sedang login.
 * Dilindungi middleware: auth:api + role:creator
 */
class CreatorStudioController extends Controller
{
    // GET /api/creator/films
    public function index()
    {
        $films = auth('api')->user()->films()->latest()->orderByDesc('id')->paginate(10);

        return FilmResource::collection($films);
    }

    // POST /api/creator/films (multipart/form-data, field poster opsional)
    public function store(StoreFilmRequest $request)
    {
        $data = $request->safe()->except('poster');
        $data['user_id'] = auth('api')->id();
        $path = null;

        if ($request->hasFile('poster')) {
            $path = $request->file('poster')->store('posters', 'public');
            $data['poster_path'] = $path;
        }

        try {
            $film = Film::create($data);
        } catch (Throwable $e) {
            if ($path) Storage::disk('public')->delete($path);
            throw $e;
        }

        return (new FilmResource($film->refresh()->load('creator')))
            ->additional(['message' => 'Film berhasil ditambahkan'])
            ->response()->setStatusCode(201);
    }

    // GET /api/creator/films/{film}
    public function show(Film $film)
    {
        if ($resp = $this->denyIfNotOwner($film)) return $resp;

        return new FilmResource($film->load('creator'));
    }

    // PATCH /api/creator/films/{film}
    // Catatan: upload file + PATCH -> kirim POST dengan field _method=PATCH
    public function update(StoreFilmRequest $request, Film $film)
    {
        if ($resp = $this->denyIfNotOwner($film)) return $resp;

        $data = $request->safe()->except('poster');
        $oldPath = $film->poster_path;
        $newPath = null;

        if ($request->hasFile('poster')) {
            $newPath = $request->file('poster')->store('posters', 'public');
            $data['poster_path'] = $newPath;
        }

        try {
            $film->update($data);
        } catch (Throwable $e) {
            if ($newPath) Storage::disk('public')->delete($newPath);
            throw $e;
        }

        if ($newPath && $oldPath) Storage::disk('public')->delete($oldPath);

        return (new FilmResource($film->load('creator')))
            ->additional(['message' => 'Film berhasil diperbarui']);
    }

    // DELETE /api/creator/films/{film}
    public function destroy(Film $film)
    {
        if ($resp = $this->denyIfNotOwner($film)) return $resp;

        $path = $film->poster_path;
        $film->delete();
        if ($path) Storage::disk('public')->delete($path);

        return response()->json(['message' => 'Film berhasil dihapus']);
    }

    private function denyIfNotOwner(Film $film)
    {
        if ($film->user_id !== auth('api')->id()) {
            return response()->json(['message' => 'Forbidden. Film ini bukan milik Anda'], 403);
        }
        return null;
    }
}
