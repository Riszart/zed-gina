# ZED-GINA — Tu Bodega de Confianza (SmartPOS & Tienda Online)

Ecosistema omnicanal desacoplado (ejecución nativa sin Docker) preparado para **PWA / TWA (Trusted Web Activity en Android / Google Play)** y **despliegue en producción con HTTPS**.

## 1. Estructura del Ecosistema (4 Carpetas)
* `1_backend-api/`: API RESTful en Laravel 13 (PHP 8.4+) con soporte HTTPS detrás de proxy (`trustProxies`, `URL::forceScheme('https')`), Sanctum, auditoría inmutable y endpoint `/.well-known/assetlinks.json`.
* `2_frontend-admin-pos/`: Sistema Administrativo y Caja Registradora POS (React 19 + CSS Puro) con `manifest.webmanifest`, `sw.js`, íconos TWA (`192x192`, `512x512`, `maskable`) y `twa-manifest.json`.
* `3_pagina-web-clientes/`: Tienda Online Pública (React 19 + Sass + Pug.js) con `manifest.webmanifest`, `sw.js`, íconos TWA, `twa-manifest.json`, meta etiquetas sociales y protección anti-inspección.
* `4_base-de-datos/`: Esquema MySQL 8.4 (`01_schema_ddl.sql`), semilla limpia (`02_seed_inicial.sql`) y respaldos diarios (`03_backup_diario.sh`).

## 2. Arranque Local (Desarrollo / Red Local)
```bash
chmod +x iniciar.sh configurar-https.sh 4_base-de-datos/03_backup_diario.sh
./iniciar.sh
```

## 3. Paso a Producción con HTTPS Obligatorio + App Android (TWA)
Cuando ya tengas tus dominios con certificado SSL (`https://`):
```bash
./configurar-https.sh
```
El asistente te pedirá tus 3 URLs `https://` (Tienda Web, Sistema POS y API Backend) y la huella `SHA-256` de tu certificado Android, actualizará automáticamente todos los `.env`, regenerará `/.well-known/assetlinks.json` y compilará las carpetas `dist/` listas para Nginx/Apache (ver `deploy/nginx-https.conf.example`).

Para compilar las apps Android TWA (`.apk` / `.aab`) usando Bubblewrap:
```bash
npx @bubblewrap/cli init --manifest https://zedgina.pe/manifest.webmanifest
npx @bubblewrap/cli build
```
