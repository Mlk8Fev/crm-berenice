<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Données CRM, une table par collection de l'ancien CRM.
 *
 * Phase expérimentale : chaque enregistrement garde la forme de l'objet JS
 * d'origine (colonne `data`, chiffrée). Le cloisonnement se fait par
 * `workspace_id` ; `uid` est l'identifiant généré côté navigateur.
 */
return new class extends Migration
{
    public const COLLECTIONS = ['prospects', 'taches', 'comptes', 'tickets'];

    public function up(): void
    {
        foreach (self::COLLECTIONS as $name) {
            Schema::create($name, function (Blueprint $table) {
                $table->id();
                $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
                $table->string('uid', 64);
                $table->longText('data');
                $table->timestamps();
                $table->unique(['workspace_id', 'uid']);
            });
        }

        Schema::create('workspace_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->unique()->constrained()->cascadeOnDelete();
            $table->longText('data');
            $table->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 64);
            $table->string('subject', 128)->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['workspace_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('workspace_settings');
        foreach (array_reverse(self::COLLECTIONS) as $name) {
            Schema::dropIfExists($name);
        }
    }
};
