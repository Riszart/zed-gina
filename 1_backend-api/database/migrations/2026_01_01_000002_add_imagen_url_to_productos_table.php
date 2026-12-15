<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('productos') && !Schema::hasColumn('productos', 'imagen_url')) {
            Schema::table('productos', function (Blueprint $table) {
                $table->string('imagen_url', 500)->nullable()->after('fecha_vencimiento');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('productos') && Schema::hasColumn('productos', 'imagen_url')) {
            Schema::table('productos', function (Blueprint $table) {
                $table->dropColumn('imagen_url');
            });
        }
    }
};
