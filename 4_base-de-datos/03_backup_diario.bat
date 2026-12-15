@echo off
setlocal enabledelayedexpansion

set SCRIPT_DIR=%~dp0
set BACKUP_DIR=%SCRIPT_DIR%04_backups_diarios
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

if "%DB_HOST%"=="" set DB_HOST=127.0.0.1
if "%DB_PORT%"=="" set DB_PORT=3306
if "%DB_NAME%"=="" set DB_NAME=z3dgina_smartpos
if "%DB_USER%"=="" set DB_USER=root

for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set dt=%%I
set TIMESTAMP=%dt:~0,4%-%dt:~4,2%-%dt:~6,2%_%dt:~8,2%-%dt:~10,2%-%dt:~12,2%
set OUT_FILE=%BACKUP_DIR%\z3dgina_backup_%TIMESTAMP%.sql

if "%DB_PASS%"=="" (
    mysqldump -h %DB_HOST% -P %DB_PORT% -u %DB_USER% --routines --triggers --single-transaction %DB_NAME% > "%OUT_FILE%"
) else (
    mysqldump -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASS% --routines --triggers --single-transaction %DB_NAME% > "%OUT_FILE%"
)

if %errorlevel%==0 (
    echo [OK] Respaldo generado en: %OUT_FILE%
) else (
    echo [ERROR] No se pudo generar el respaldo. Verifique mysqldump y credenciales.
)
endlocal
