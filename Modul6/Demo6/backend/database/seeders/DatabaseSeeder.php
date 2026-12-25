<?php

namespace Database\Seeders;

use App\Models\Film;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ===== Akun seeder: ubah email / password di sini =====
        User::create([
            'name' => 'FlipPlay Admin',
            'email' => 'admin@flipplay.test',
            'password' => 'password123',
            'role' => User::ROLE_ADMIN,
        ]);

        $creator = User::create([
            'name' => 'FlipPlay Creator',
            'email' => 'creator@flipplay.test',
            'password' => 'password123',
            'role' => User::ROLE_CREATOR,
        ]);

        $creator2 = User::create([
            'name' => 'FlipPlay Creator 2',
            'email' => 'creator2@flipplay.test',
            'password' => 'password123',
            'role' => User::ROLE_CREATOR,
        ]);

        User::create([
            'name' => 'FlipPlay User',
            'email' => 'user@flipplay.test',
            'password' => 'password123',
            'role' => User::ROLE_USER,
        ]);

        User::create([
            'name' => 'FlipPlay User 2',
            'email' => 'user2@flipplay.test',
            'password' => 'password123',
            'role' => User::ROLE_USER,
        ]);

        // Data awal sama seperti PlayEngine di Modul 3
        $films = [
            ['Inception', 148, 8.8, 'Sci-Fi'],
            ['Interstellar', 169, 8.7, 'Sci-Fi'],
            ['Spirited Away', 125, 8.6, 'Animation'],
            ['The Dark Knight', 152, 9.0, 'Action'],
        ];

        foreach ($films as [$title, $duration, $rating, $genre]) {
            Film::create([
                'title' => $title,
                'duration' => $duration,
                'rating' => $rating,
                'genre' => $genre,
                'user_id' => $creator->id,
            ]);
        }
    }
}
