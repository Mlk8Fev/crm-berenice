<?php

namespace App\Http\Requests;

use App\Models\Crm\Collections;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/** Un document envoyé par le CRM (prospect, tâche, compte, ticket ou réglages). */
class CrmDocumentRequest extends FormRequest
{
    public const MAX_BYTES = 512 * 1024;

    public function rules(): array
    {
        return ['data' => ['present', 'array']];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            if (strlen($this->getContent()) > self::MAX_BYTES) {
                $validator->errors()->add('data', 'Document trop volumineux.');
            }
            $collection = $this->route('collection');
            if ($collection !== null && ! in_array($collection, Collections::names(), true)) {
                $validator->errors()->add('collection', 'Collection inconnue.');
            }
        }];
    }
}
