<?php

namespace App\Http\Controllers\Crm;

use App\Http\Controllers\Controller;
use App\Support\CurrentWorkspace;
use Illuminate\View\View;

class CrmController extends Controller
{
    public function __invoke(CurrentWorkspace $current): View
    {
        return view('crm.app', ['workspace' => $current->get()]);
    }
}
