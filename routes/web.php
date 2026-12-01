<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\WorkspaceController;
use App\Http\Controllers\Auth\FirstPasswordController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Crm\CrmController;
use App\Http\Controllers\Crm\DataController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => auth()->check() ? redirect(auth()->user()->homeRoute()) : redirect()->route('login'));

/* Connexion (invités) */
Route::middleware('guest')->group(function () {
    Route::get('connexion', [LoginController::class, 'create'])->name('login');
    Route::post('connexion', [LoginController::class, 'store']);
    Route::get('mot-de-passe-oublie', [PasswordResetController::class, 'request'])->name('password.request');
    Route::post('mot-de-passe-oublie', [PasswordResetController::class, 'email'])->middleware('throttle:5,1')->name('password.email');
    Route::get('reinitialiser/{token}', [PasswordResetController::class, 'edit'])->name('password.reset');
    Route::post('reinitialiser', [PasswordResetController::class, 'update'])->middleware('throttle:5,1')->name('password.store');
});

Route::middleware('auth')->group(function () {
    Route::post('deconnexion', [LoginController::class, 'destroy'])->name('logout');
    Route::get('premiere-connexion', [FirstPasswordController::class, 'edit'])->name('password.first.edit');
    Route::put('premiere-connexion', [FirstPasswordController::class, 'update'])->name('password.first.update');

    Route::middleware('password.changed')->group(function () {
        /* Mon compte (admin et titulaires) */
        Route::get('compte', [AccountController::class, 'show'])->name('account.show');
        Route::put('compte/mot-de-passe', [AccountController::class, 'updatePassword'])->name('account.password');
        Route::delete('compte/sessions', [AccountController::class, 'destroyOtherSessions'])->name('account.sessions.destroy');

        /* Panneau d'administration */
        Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
            Route::get('/', [WorkspaceController::class, 'index'])->name('workspaces.index');
            Route::get('espaces/nouveau', [WorkspaceController::class, 'create'])->name('workspaces.create');
            Route::post('espaces', [WorkspaceController::class, 'store'])->name('workspaces.store');
            Route::get('espaces/{workspace:slug}', [WorkspaceController::class, 'show'])->name('workspaces.show');
            Route::post('espaces/{workspace:slug}/suspendre', [WorkspaceController::class, 'suspend'])->name('workspaces.suspend');
            Route::post('espaces/{workspace:slug}/reactiver', [WorkspaceController::class, 'reactivate'])->name('workspaces.reactivate');
            Route::post('espaces/{workspace:slug}/mot-de-passe', [WorkspaceController::class, 'resetPassword'])->name('workspaces.reset-password');
            Route::delete('espaces/{workspace:slug}', [WorkspaceController::class, 'destroy'])->name('workspaces.destroy');
            Route::get('journal', [AuditLogController::class, 'index'])->name('audit.index');
        });

        /* Le CRM de l'espace */
        Route::middleware('workspace')->group(function () {
            Route::get('crm', CrmController::class)->name('crm');
            Route::prefix('crm/api')->name('crm.api.')->middleware('throttle:crm')->group(function () {
                Route::get('data', [DataController::class, 'index'])->name('data');
                Route::put('config', [DataController::class, 'saveConfig'])->name('config');
                Route::post('import', [DataController::class, 'import'])->name('import');
                Route::get('export', [DataController::class, 'export'])->name('export');
                Route::put('{collection}/{uid}', [DataController::class, 'upsert'])->name('upsert');
                Route::delete('{collection}/{uid}', [DataController::class, 'destroy'])->name('destroy');
            });
        });
    });
});
