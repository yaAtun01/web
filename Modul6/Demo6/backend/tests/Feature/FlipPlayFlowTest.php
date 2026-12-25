<?php

namespace Tests\Feature;

use App\Models\Film;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FlipPlayFlowTest extends TestCase
{
    use DatabaseTransactions;

    public function test_complete_flipplay_auth_role_upload_and_logout_flow(): void
    {
        Storage::fake('public');

        // 1. Registrasi & login sebagai pengguna baru dengan role user
        //    Sekalipun client mengirim role=creator, backend tetap memaksa role=user
        $email = 'newuser_' . uniqid() . '@flipplay.test';
        $this->postJson('/api/auth/register', [
            'name' => 'Pengguna Baru',
            'email' => $email,
            'password' => 'password123',
            'role' => User::ROLE_CREATOR,
        ])->assertCreated()
          ->assertJsonPath('user.role', User::ROLE_USER);

        $userLogin = $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => 'password123',
        ])->assertOk()
          ->assertJsonStructure(['token', 'token_type', 'user']);

        $userToken = $userLogin->json('token');

        // 2. Halaman utama menampilkan konten FlipPlay
        $this->getJson('/api/films')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta']);

        // 3. User dengan role user tidak dapat mengakses Creator Studio (403)
        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->getJson('/api/creator/films')
            ->assertForbidden();

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson('/api/creator/films', [
                'title' => 'Unauthorized Film',
                'duration' => 90,
                'rating' => 7.5,
            ])->assertForbidden();

        // 4. Pengguna yang belum login tidak dapat mengakses Creator Studio (401)
        $this->flushHeaders();
        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/creator/films')->assertUnauthorized();
        $this->postJson('/api/creator/films', [
            'title' => 'Guest Film',
            'duration' => 90,
            'rating' => 7.5,
        ])->assertUnauthorized();

        // 5. Pengguna dengan role creator melakukan login
        $creatorEmail = 'creator_' . uniqid() . '@flipplay.test';
        User::create([
            'name' => 'Creator Baru',
            'email' => $creatorEmail,
            'password' => 'password123',
            'role' => User::ROLE_CREATOR,
        ]);

        $creatorLogin = $this->postJson('/api/auth/login', [
            'email' => $creatorEmail,
            'password' => 'password123',
        ])->assertOk()
          ->assertJsonPath('user.role', User::ROLE_CREATOR);

        $creatorToken = $creatorLogin->json('token');

        // 6 & 7. Creator menambahkan konten baru + unggah file cover/poster
        $poster = UploadedFile::fake()->image('cover.jpg', 300, 450);

        $createRes = $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->post('/api/creator/films', [
                'title' => 'Film Baru Creator',
                'duration' => 128,
                'rating' => 9.1,
                'genre' => 'Sci-Fi',
                'synopsis' => 'Sinopsis film baru',
                'poster' => $poster,
            ], ['Accept' => 'application/json'])
            ->assertCreated();

        $filmId = $createRes->json('data.id');
        $posterPath = $createRes->json('data.poster_path');
        $posterUrl = $createRes->json('data.poster_url');

        $this->assertNotNull($posterPath);
        $this->assertStringContainsString('/storage/' . $posterPath, $posterUrl);
        Storage::disk('public')->assertExists($posterPath);

        // 8 & 9. Konten yang baru diunggah langsung tampil di halaman utama beserta URL poster dari API
        $catalogRes = $this->getJson('/api/films')->assertOk();
        $this->assertSame($filmId, $catalogRes->json('data.0.id'));
        $this->assertSame($posterUrl, $catalogRes->json('data.0.poster_url'));

        // 10. Pengguna melakukan logout
        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->postJson('/api/auth/logout')
            ->assertOk();

        // 11. Setelah logout, aksi protected ditolak (baik dengan token lama maupun tanpa token)
        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->getJson('/api/me')
            ->assertUnauthorized();

        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->getJson('/api/creator/films')
            ->assertUnauthorized();

        $this->flushHeaders();
        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/me')->assertUnauthorized();
    }

    public function test_admin_can_register_creator_and_manage_user_roles(): void
    {
        $user = User::create([
            'name' => 'Target User',
            'email' => 'target_' . uniqid() . '@flipplay.test',
            'password' => 'password123',
            'role' => User::ROLE_USER,
        ]);

        $admin = User::create([
            'name' => 'Test Admin',
            'email' => 'admin_' . uniqid() . '@flipplay.test',
            'password' => 'password123',
            'role' => User::ROLE_ADMIN,
        ]);

        // Guest tidak bisa akses endpoint admin (401)
        $this->getJson('/api/admin/users')->assertUnauthorized();

        // User biasa tidak bisa akses endpoint admin (403)
        $userToken = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password123',
        ])->json('token');

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->getJson('/api/admin/users')
            ->assertForbidden();

        // Login sebagai admin
        $this->flushHeaders();
        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();

        $adminToken = $this->postJson('/api/auth/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk()
          ->assertJsonPath('user.role', User::ROLE_ADMIN)
          ->json('token');

        // Admin dapat melihat daftar pengguna
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/admin/users')
            ->assertOk()
            ->assertJsonStructure(['data']);

        // Admin dapat mendaftarkan akun creator baru
        $newCreatorEmail = 'creator_by_admin_' . uniqid() . '@flipplay.test';
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/admin/creators', [
                'name' => 'Creator Terdaftar Admin',
                'email' => $newCreatorEmail,
                'password' => 'password123',
            ])->assertCreated()
              ->assertJsonPath('user.role', User::ROLE_CREATOR);

        // Admin dapat mengubah role user -> creator lalu kembali ke user
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/admin/users/{$user->id}/role", ['role' => User::ROLE_CREATOR])
            ->assertOk()
            ->assertJsonPath('user.role', User::ROLE_CREATOR);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/admin/users/{$user->id}/role", ['role' => User::ROLE_USER])
            ->assertOk()
            ->assertJsonPath('user.role', User::ROLE_USER);

        // Admin tidak boleh mengubah atau menghapus akun admin (403)
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/admin/users/{$admin->id}/role", ['role' => User::ROLE_USER])
            ->assertForbidden();

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->deleteJson("/api/admin/users/{$admin->id}")
            ->assertForbidden();

        // Admin dapat menghapus akun dengan role lain (user / creator)
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->deleteJson("/api/admin/users/{$user->id}")
            ->assertOk();

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
    }
}
