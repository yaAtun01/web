<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            UserSeeder::class,
            MediaSeeder::class,
        ]);

        $users = User::orderBy('id')->get();
        $media = Media::orderBy('id')->get();

        if ($users->count() >= 3 && $media->count() >= 5) {
            $users[0]->media()->syncWithoutDetaching([$media[0]->id, $media[1]->id]);
            $users[1]->media()->syncWithoutDetaching([$media[1]->id, $media[2]->id, $media[3]->id]);
            $users[2]->media()->syncWithoutDetaching([$media[4]->id]);
        }
    }
}

