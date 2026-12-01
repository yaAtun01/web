<?php

namespace Database\Seeders;

use App\Models\Media;
use Illuminate\Database\Seeder;

class MediaSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $mediaItems = [
            [
                'name' => 'Sousou no Frieren',
                'path' => '/media/sousou-no-frieren.mp4',
                'description' => 'Setelah mengalahkan Raja Iblis bersama kelompok pahlawannya, penyihir elf Frieren memulai perjalanan baru untuk memahami manusia dan kenangan.',
                'rating' => 9.40,
                'episode' => '28 Episode',
            ],
            [
                'name' => 'Fullmetal Alchemist: Brotherhood',
                'path' => '/media/fmab.mp4',
                'description' => 'Dua bersaudara alkemis, Edward dan Alphonse Elric, mencari Batu Bertuah demi mengembalikan tubuh mereka yang hilang akibat transmutasi terlarang.',
                'rating' => 9.25,
                'episode' => '64 Episode',
            ],
            [
                'name' => 'Attack on Titan',
                'path' => '/media/attack-on-titan.mp4',
                'description' => 'Umat manusia berjuang bertahan hidup di balik tembok raksasa dari ancaman para Titan pemakan manusia.',
                'rating' => 9.10,
                'episode' => '87 Episode',
            ],
            [
                'name' => 'Jujutsu Kaisen',
                'path' => '/media/jujutsu-kaisen.mp4',
                'description' => 'Yuji Itadori bergabung dengan sekolah penyihir Jujutsu untuk membasmi kutukan berbahaya setelah menelan jari Sukuna.',
                'rating' => 8.85,
                'episode' => '47 Episode',
            ],
            [
                'name' => 'Spy x Family',
                'path' => '/media/spy-x-family.mp4',
                'description' => 'Seorang mata-mata, pembunuh bayaran, dan anak pembaca pikiran membentuk keluarga palsu demi menjaga perdamaian dunia.',
                'rating' => 8.60,
                'episode' => '37 Episode',
            ],
        ];

        foreach ($mediaItems as $item) {
            Media::updateOrCreate(
                ['name' => $item['name']],
                $item
            );
        }
    }
}
