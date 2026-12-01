<?php

namespace Tests\Feature;

use App\Models\Crm\Prospect;
use App\Models\User;
use App\Models\Workspace;
use App\Support\CurrentWorkspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Tests\TestCase;

class WorkspaceIsolationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_workspace_only_sees_its_own_documents(): void
    {
        $alice = User::factory()->withWorkspace()->create();
        $bob = User::factory()->withWorkspace()->create();

        $this->actingAs($alice)->putJson('/crm/api/prospects/p1', ['data' => ['nom' => 'Shop Alice']])->assertOk();
        $this->actingAs($bob)->putJson('/crm/api/prospects/p2', ['data' => ['nom' => 'Shop Bob']])->assertOk();

        $this->actingAs($alice)->getJson('/crm/api/data')
            ->assertOk()
            ->assertJsonCount(1, 'prospects')
            ->assertJsonPath('prospects.0.id', 'p1')
            ->assertJsonPath('prospects.0.nom', 'Shop Alice');
    }

    public function test_same_uid_in_two_workspaces_never_collides(): void
    {
        $alice = User::factory()->withWorkspace()->create();
        $bob = User::factory()->withWorkspace()->create();

        $this->actingAs($alice)->putJson('/crm/api/prospects/same', ['data' => ['nom' => 'A']]);
        $this->actingAs($bob)->putJson('/crm/api/prospects/same', ['data' => ['nom' => 'B']]);
        $this->actingAs($bob)->deleteJson('/crm/api/prospects/same')->assertNoContent();

        $this->actingAs($alice)->getJson('/crm/api/data')->assertJsonPath('prospects.0.nom', 'A');
        $this->assertSame(1, DB::table('prospects')->count());
    }

    public function test_queries_without_an_active_workspace_fail_loudly(): void
    {
        $this->expectException(RuntimeException::class);
        Prospect::count();
    }

    public function test_crm_data_is_encrypted_at_rest(): void
    {
        $user = User::factory()->withWorkspace()->create();
        $this->actingAs($user)->putJson('/crm/api/prospects/p1', ['data' => ['tel' => '+225 07 87 05 60 80']]);

        $raw = DB::table('prospects')->value('data');
        $this->assertStringNotContainsString('+225', $raw);

        app(CurrentWorkspace::class)->runAs($user->workspace, function () {
            $this->assertSame('+225 07 87 05 60 80', Prospect::first()->data['tel']);
        });
    }

    public function test_admin_cannot_open_a_crm(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->get('/crm')->assertRedirect(route('admin.workspaces.index'));
        $this->actingAs($admin)->getJson('/crm/api/data')->assertRedirect();
    }

    public function test_suspended_workspace_is_locked_out(): void
    {
        $user = User::factory()->withWorkspace(Workspace::factory()->suspended()->create())->create();

        $this->actingAs($user)->getJson('/crm/api/data')->assertStatus(423);
        $this->assertGuest();
    }
}
