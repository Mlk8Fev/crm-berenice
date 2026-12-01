<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CrmApiTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->withWorkspace()->create();
        $this->actingAs($this->user);
    }

    public function test_upsert_then_update_keeps_a_single_document(): void
    {
        $this->putJson('/crm/api/taches/t1', ['data' => ['titre' => 'Appeler', 'id' => 'ignored']])->assertOk();
        $this->putJson('/crm/api/taches/t1', ['data' => ['titre' => 'Rappeler']])->assertOk();

        $this->getJson('/crm/api/data')
            ->assertJsonCount(1, 'taches')
            ->assertJsonPath('taches.0', ['id' => 't1', 'titre' => 'Rappeler']);
    }

    public function test_unknown_collection_and_bad_ids_are_rejected(): void
    {
        $this->putJson('/crm/api/users/x', ['data' => []])->assertStatus(422);
        $this->putJson('/crm/api/prospects/'.str_repeat('a', 65), ['data' => []])->assertStatus(422);
        $this->putJson('/crm/api/prospects/a.b', ['data' => []])->assertStatus(422);
        $this->putJson('/crm/api/prospects/ok', [])->assertStatus(422);
    }

    public function test_config_roundtrip(): void
    {
        $this->getJson('/crm/api/data')->assertJsonPath('cfg', []);
        $this->putJson('/crm/api/config', ['data' => ['appels' => 120, 'appelant' => 'Bérénice']])->assertOk();
        $this->getJson('/crm/api/data')->assertJsonPath('cfg.appels', 120)->assertJsonPath('cfg.appelant', 'Bérénice');
    }

    public function test_import_legacy_export_then_export_again(): void
    {
        $legacy = [
            'cfg' => ['appels' => 100],
            'prospects' => [['id' => 'y1', 'nom' => 'Bello shop', 'statut' => 'a_contacter'], ['nom' => 'sans id']],
            'taches' => [['id' => 'y2', 'titre' => 'RDV']],
            'comptes' => [],
            'tickets' => [],
        ];

        $this->postJson('/crm/api/import', $legacy)
            ->assertOk()
            ->assertJsonPath('imported.prospects', 1)
            ->assertJsonPath('imported.taches', 1);

        $export = $this->get('/crm/api/export')->assertOk()->assertHeader('Content-Disposition');
        $data = json_decode($export->getContent(), true);
        $this->assertSame('Bello shop', $data['prospects'][0]['nom']);
        $this->assertSame(100, $data['cfg']['appels']);
    }

    public function test_api_requires_authentication(): void
    {
        auth()->logout();
        $this->getJson('/crm/api/data')->assertUnauthorized();
    }

    public function test_crm_page_renders_with_security_headers(): void
    {
        $this->get('/crm')
            ->assertOk()
            ->assertSee('data-workspace="'.e($this->user->workspace->name).'"', false)
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Content-Security-Policy');
    }
}
