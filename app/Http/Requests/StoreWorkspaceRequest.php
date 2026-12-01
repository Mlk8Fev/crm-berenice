<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreWorkspaceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->isAdmin();
    }

    public function rules(): array
    {
        return [
            'workspace_name' => ['required', 'string', 'max:120'],
            'owner_name' => ['required', 'string', 'max:120'],
            'owner_email' => ['required', 'email', 'max:190', 'unique:users,email'],
        ];
    }

    public function attributes(): array
    {
        return [
            'workspace_name' => 'nom de l’espace',
            'owner_name' => 'nom du titulaire',
            'owner_email' => 'e-mail',
        ];
    }

    public function messages(): array
    {
        return ['owner_email.unique' => 'Un compte existe déjà avec cet e-mail.'];
    }
}
