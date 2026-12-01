<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\ResetPasswordNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_logs_in_and_lands_on_crm(): void
    {
        $user = User::factory()->withWorkspace()->create(['password' => 'secret12345']);

        $this->post('/connexion', ['email' => $user->email, 'password' => 'secret12345'])
            ->assertRedirect(route('crm'));
        $this->assertAuthenticatedAs($user);
        $this->assertNotNull($user->fresh()->last_login_at);
    }

    public function test_admin_lands_on_admin_panel(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'secret12345']);

        $this->post('/connexion', ['email' => $admin->email, 'password' => 'secret12345'])
            ->assertRedirect(route('admin.workspaces.index'));
    }

    public function test_login_is_locked_after_five_failures(): void
    {
        $user = User::factory()->withWorkspace()->create(['password' => 'secret12345']);

        for ($i = 0; $i < 5; $i++) {
            $this->post('/connexion', ['email' => $user->email, 'password' => 'mauvais']);
        }

        $this->post('/connexion', ['email' => $user->email, 'password' => 'secret12345'])
            ->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_temporary_password_must_be_changed_first(): void
    {
        $user = User::factory()->withWorkspace()->create(['password' => 'Temp-1234-abcd']);
        $user->forceFill(['must_change_password' => true])->save();

        $this->actingAs($user)->get('/crm')->assertRedirect(route('password.first.edit'));
        $this->actingAs($user)->getJson('/crm/api/data')->assertForbidden();

        $this->put('/premiere-connexion', [
            'current_password' => 'Temp-1234-abcd',
            'password' => 'nouveau12345',
            'password_confirmation' => 'nouveau12345',
        ])->assertRedirect(route('crm'));

        $this->assertFalse($user->fresh()->must_change_password);
        $this->get('/crm')->assertOk();
    }

    public function test_forgot_password_sends_french_link_without_revealing_accounts(): void
    {
        Notification::fake();
        $user = User::factory()->withWorkspace()->create();

        $this->post('/mot-de-passe-oublie', ['email' => $user->email])->assertSessionHas('status');
        $this->post('/mot-de-passe-oublie', ['email' => 'inconnu@example.com'])->assertSessionHas('status');

        Notification::assertSentTo($user, ResetPasswordNotification::class);
    }

    public function test_logout_other_sessions(): void
    {
        $user = User::factory()->withWorkspace()->create();
        $this->actingAs($user)->delete('/compte/sessions')->assertRedirect()->assertSessionHas('status');
    }
}
