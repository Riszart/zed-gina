<?php

namespace App\Providers;

use App\Models\Cliente;
use App\Models\Oferta;
use App\Models\Producto;
use App\Models\Proveedor;
use App\Models\Usuario;
use App\Observers\AuditObserver;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        $appUrl = (string) config('app.url', '');
        $forceHttps = filter_var(env('FORCE_HTTPS', false), FILTER_VALIDATE_BOOLEAN)
            || app()->environment('production')
            || str_starts_with($appUrl, 'https://');

        if ($forceHttps) {
            URL::forceScheme('https');
        }

        Usuario::observe(AuditObserver::class);
        Producto::observe(AuditObserver::class);
        Oferta::observe(AuditObserver::class);
        Cliente::observe(AuditObserver::class);
        Proveedor::observe(AuditObserver::class);
    }
}
