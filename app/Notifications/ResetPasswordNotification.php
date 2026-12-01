<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;

class ResetPasswordNotification extends ResetPassword
{
    public function toMail($notifiable): MailMessage
    {
        $url = route('password.reset', ['token' => $this->token, 'email' => $notifiable->getEmailForPasswordReset()]);
        $minutes = config('auth.passwords.'.config('auth.defaults.passwords').'.expire');

        return (new MailMessage)
            ->subject('Réinitialisation de ton mot de passe')
            ->greeting('Bonjour '.$notifiable->name.',')
            ->line('Tu as demandé à réinitialiser le mot de passe de ton espace CRM.')
            ->action('Choisir un nouveau mot de passe', $url)
            ->line("Ce lien est valable {$minutes} minutes.")
            ->line('Si tu n’es pas à l’origine de cette demande, ignore simplement ce message.')
            ->salutation('— '.config('app.name'));
    }
}
