<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserMediaApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_populates_users_media_and_pivot_relations(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseCount('users', 3);
        $this->assertDatabaseCount('media', 5);
        $this->assertDatabaseCount('media_user', 6);
    }

    public function test_media_crud_endpoints(): void
    {
        $storeResponse = $this->postJson('/api/media', [
            'name' => 'One Piece',
            'path' => '/media/one-piece.mp4',
            'description' => 'Petualangan Luffy mencari harta karun One Piece.',
            'rating' => 9.3,
            'episode' => '1100+ Episode',
        ]);

        $storeResponse->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'One Piece');

        $mediaId = $storeResponse->json('data.id');

        $this->getJson('/api/media')
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data');

        $this->getJson("/api/media/{$mediaId}")
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $mediaId);

        $this->putJson("/api/media/{$mediaId}", [
            'rating' => 9.5,
        ])
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.rating', 9.5);

        $this->deleteJson("/api/media/{$mediaId}")
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->getJson("/api/media/{$mediaId}")
            ->assertStatus(404)
            ->assertJsonPath('success', false)
            ->assertJsonStructure(['success', 'message']);
    }

    public function test_get_media_by_user_attach_and_detach(): void
    {
        $this->seed(DatabaseSeeder::class);

        $user = User::orderBy('id')->first();
        $unattachedMedia = Media::orderBy('id')->skip(2)->first();
        $secondUnattachedMedia = Media::orderBy('id')->skip(3)->first();

        // 1. GET media by user (eager loading)
        $this->getJson("/api/users/{$user->id}/media")
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.id', $user->id)
            ->assertJsonPath('data.total_media', 2)
            ->assertJsonCount(2, 'data.media');

        // 2. POST attach single media_id
        $this->postJson("/api/users/{$user->id}/media/attach", [
            'media_id' => $unattachedMedia->id,
        ])
            ->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('attached_media_ids', [$unattachedMedia->id])
            ->assertJsonCount(3, 'data.media');

        // 3. Duplicate attach returns 409
        $this->postJson("/api/users/{$user->id}/media/attach", [
            'media_id' => $unattachedMedia->id,
        ])
            ->assertStatus(409)
            ->assertJsonPath('success', false);

        // 4. POST attach array media_ids
        $this->postJson("/api/users/{$user->id}/media/attach", [
            'media_ids' => [$secondUnattachedMedia->id],
        ])
            ->assertStatus(201)
            ->assertJsonCount(4, 'data.media');

        // 5. DELETE detach via JSON body
        $this->deleteJson("/api/users/{$user->id}/media/detach", [
            'media_id' => $unattachedMedia->id,
        ])
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('detached_media_ids', [$unattachedMedia->id])
            ->assertJsonCount(3, 'data.media');

        // 6. DELETE detach via URL parameter
        $this->deleteJson("/api/users/{$user->id}/media/{$secondUnattachedMedia->id}")
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('detached_media_ids', [$secondUnattachedMedia->id])
            ->assertJsonCount(2, 'data.media');

        // 7. Detach non-attached media returns 404
        $this->deleteJson("/api/users/{$user->id}/media/{$secondUnattachedMedia->id}")
            ->assertStatus(404)
            ->assertJsonPath('success', false);
    }

    public function test_users_crud_endpoints(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->getJson('/api/users')
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonCount(3, 'data');

        $create = $this->postJson('/api/users', [
            'name' => 'Andi Pratama',
            'email' => 'andi@example.com',
            'password' => 'secret123',
        ]);

        $create->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.email', 'andi@example.com');
    }
}
