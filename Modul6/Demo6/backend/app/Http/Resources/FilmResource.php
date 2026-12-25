<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FilmResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'duration' => $this->duration,
            'rating' => $this->rating,
            'genre' => $this->genre,
            'synopsis' => $this->synopsis,
            'poster_path' => $this->poster_path,
            // URL publik poster (via php artisan storage:link)
            'poster_url' => $this->poster_path ? asset('storage/' . $this->poster_path) : null,
            'creator' => $this->whenLoaded('creator', fn () => [
                'id' => $this->creator->id,
                'name' => $this->creator->name,
            ]),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
