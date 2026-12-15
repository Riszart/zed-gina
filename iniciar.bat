@echo off
setlocal enabledelayedexpansion

set ROOT_DIR=%~dp0
if "%DB_HOST%"=="" set DB_HOST=127.0.0.1
if "%DB_PORT%"=="" set DB_PORT=3306
if "%DB_USER%"=="" set DB_USER=root

echo ==================================================================
echo   Z3dGina SmartPOS ^& Web v5.0 - Arranque Local Nativo (SIN Docker)
echo ==================================================================

if not exist "%ROOT_DIR%1_backend-api\.env" copy "%ROOT_DIR%1_backend-api\.env.example" "%ROOT_DIR%1_backend-api\.env" >nul
if not exist "%ROOT_DIR%2_frontend-admin-pos\.env" copy "%ROOT_DIR%2_frontend-admin-pos\.env.example" "%ROOT_DIR%2_frontend-admin-pos\.env" >nul
if not exist "%ROOT_DIR%3_pagina-web-clientes\.env" copy "%ROOT_DIR%3_pagina-web-clientes\.env.example" "%ROOT_DIR%3_pagina-web-clientes\.env" >nul

echo [1/4] Configurando base de datos MySQL local (z3dgina_smartpos)...
if "%DB_PASS%"=="" (
    mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% < "%ROOT_DIR%4_base-de-datos\01_schema_ddl.sql"
    mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% < "%ROOT_DIR%4_base-de-datos\02_seed_inicial.sql"
) else (
    mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASS% < "%ROOT_DIR%4_base-de-datos\01_schema_ddl.sql"
    mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASS% < "%ROOT_DIR%4_base-de-datos\02_seed_inicial.sql"
)

echo [2/4] Preparando Backend API (Laravel 13 / PHP 8.4)...
cd /d "%ROOT_DIR%1_backend-api"
if not exist "vendor" call composer install --no-interaction --prefer-dist
call php artisan key:generate --force
call php artisan migrate --force

echo [3/4] Preparando Frontend Admin/POS (React 19 + CSS Puro)...
cd /d "%ROOT_DIR%2_frontend-admin-pos"
if not exist "node_modules" call npm install

echo [4/4] Preparando Pagina Web Clientes (React 19 + Sass + Pug.js)...
cd /d "%ROOT_DIR%3_pagina-web-clientes"
if not exist "node_modules" call npm install

echo.
echo Levantando servicios en paralelo...
start "Z3dGina Backend API (8000)" cmd /k "cd /d "%ROOT_DIR%1_backend-api" && php artisan serve --host=0.0.0.0 --port=8000"
start "Z3dGina Admin/POS (5173)" cmd /k "cd /d "%ROOT_DIR%2_frontend-admin-pos" && npm run dev -- --port 5173"
start "Z3dGina Web Clientes (5174)" cmd /k "cd /d "%ROOT_DIR%3_pagina-web-clientes" && npm run dev -- --port 5174"

echo.
echo   -^> API Laravel 13:          http://localhost:8000/api/v1
echo   -^> Admin / POS (CSS Puro):  http://localhost:5173
echo   -^> Web Clientes (Pug/Sass): http://localhost:5174
echo.
echo Si es el primer arranque, abre http://localhost:5173 para crear al primer Dueno.
endlocal
