<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_creates_a_workspace_with_a_temporary_password(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)->post('/admin/espaces', [
            'workspace_name' => 'Bérénice — Yango Food',
            'owner_name' => 'Bérénice',
            'owner_email' => 'Berenice@Example.com',
        ]);

        $workspace = Workspace::firstOrFail();
        $response->assertRedirect(route('admin.workspaces.show', $workspace));
        $response->assertSessionHas('credentials.email', 'berenice@example.com');

        $owner = $workspace->owner;
        $this->assertTrue($owner->must_change_password);
        $this->assertFalse($owner->is_admin);
        $this->assertTrue(Hash::check(session('credentials.password'), $owner->password));
    }

    public function test_owner_cannot_reach_admin_panel(): void
    {
        $owner = User::factory()->withWorkspace()->create();
        $this->actingAs($owner)->get('/admin')->assertForbidden();
    }

    public function test_admin_only_sees_volumes_not_content(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->withWorkspace()->create();
        $this->actingAs($owner)->putJson('/crm/api/prospects/p1', ['data' => ['nom' => 'Secret Shop']]);

        $this->actingAs($admin)->get(route('admin.workspaces.show', $owner->workspace))
            ->assertOk()
            ->assertDontSee('Secret Shop');
    }

    public function test_suspend_reactivate_and_reset_password(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->withWorkspace()->create();
        $workspace = $owner->workspace;

        $this->actingAs($admin)->post(route('admin.workspaces.suspend', $workspace))->assertRedirect();
        $this->assertTrue($workspace->fresh()->isSuspended());

        $this->post(route('admin.workspaces.reactivate', $workspace))->assertRedirect();
        $this->assertFalse($workspace->fresh()->isSuspended());

        $this->post(route('admin.workspaces.reset-password', $workspace))->assertSessionHas('credentials.password');
        $this->assertTrue($owner->fresh()->must_change_password);
    }

    public function test_delete_requires_typing_the_name_and_removes_everything(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->withWorkspace()->create();
        $workspace = $owner->workspace;
        $this->actingAs($owner)->putJson('/crm/api/prospects/p1', ['data' => ['nom' => 'X']]);

        $this->actingAs($admin)->delete(route('admin.workspaces.destroy', $workspace), ['confirm_name' => 'mauvais'])
            ->assertSessionHasErrors('confirm_name');
        $this->assertModelExists($workspace);

        $this->delete(route('admin.workspaces.destroy', $workspace), ['confirm_name' => $workspace->name])
            ->assertRedirect(route('admin.workspaces.index'));
        $this->assertModelMissing($workspace);
        $this->assertModelMissing($owner);
        $this->assertSame(0, DB::table('prospects')->count());
    }

    public function test_admin_pages_render(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->withWorkspace()->create();

        $this->actingAs($admin)->get('/admin')->assertOk()->assertSee('Espaces');
        $this->get('/admin/espaces/nouveau')->assertOk();
        $this->get('/admin/journal')->assertOk();
        $this->get('/compte')->assertOk();
    }
}
