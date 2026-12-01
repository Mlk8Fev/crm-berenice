<?php

use Illuminate\Support\Facades\Schedule;

// Purge du journal d'audit au-delà de 180 jours (cron Hostinger : `php artisan schedule:run` chaque minute).
Schedule::command('model:prune')->daily();
