<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('films', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->unsignedInteger('duration');          // menit
            $table->decimal('rating', 3, 1)->default(0);  // 0.0 - 10.0
            $table->string('genre')->default('General');
            $table->text('synopsis')->nullable();
            $table->string('poster_path')->nullable();    // path file poster di disk public
            // Creator pemilik konten
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('films');
    }
};
