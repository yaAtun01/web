<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Film extends Model
{
    protected $fillable = ['title', 'duration', 'rating', 'genre', 'synopsis', 'poster_path', 'user_id'];

    protected $casts = [
        'duration' => 'integer',
        'rating' => 'float',
    ];

    public function creator()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
