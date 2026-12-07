<?php

namespace Tests\Feature;

use App\Models\User;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class LoginRedirectTest extends TestCase
{
    public function test_guest_login_form_has_an_accessible_password_visibility_control(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertSee('data-password-toggle', false)
            ->assertSee('aria-label="Tampilkan kata sandi"', false)
            ->assertSee('aria-controls="password"', false)
            ->assertSee('password-eye-open', false)
            ->assertSee('password-eye-tutup', false)
            ->assertSee('id="dialog-validasi"', false)
            ->assertDontSee('>Tampilkan</button>', false);
    }

    #[DataProvider('roleDashboardRoutes')]
    public function test_authenticated_users_are_redirected_to_their_role_dashboard(string $role, string $route): void
    {
        $this->actingAs(new User(['role' => $role]))
            ->get('/login')
            ->assertRedirect(route($route));
    }

    public static function roleDashboardRoutes(): array
    {
        return [
            'admin' => [User::ROLE_ADMIN, 'admin.dashboard'],
            'chef' => [User::ROLE_CHEF, 'chef.dashboard'],
            'learner' => [User::ROLE_LEARNER, 'learner.dashboard'],
        ];
    }
}
