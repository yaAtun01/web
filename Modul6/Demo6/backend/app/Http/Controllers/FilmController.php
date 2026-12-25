<?php

namespace App\Http\Controllers;

use App\Http\Resources\FilmResource;
use App\Models\Film;
use Illuminate\Http\Request;

/**
 * Katalog film publik (tanpa login) - lanjutan dari katalog FlipPlay Modul 3/4.
 */
class FilmController extends Controller
{
    // GET /api/films?search=&genre=
    public function index(Request $request)
    {
        $films = Film::with('creator')
            ->when($request->search, fn ($q, $s) => $q->where('title', 'like', "%{$s}%"))
            ->when($request->genre, fn ($q, $g) => $q->where('genre', $g))
            ->latest()
            ->orderByDesc('id')
            ->paginate(10);

        return FilmResource::collection($films);
    }

    // GET /api/films/{film}
    public function show(Film $film)
    {
        return new FilmResource($film->load('creator'));
    }
}
