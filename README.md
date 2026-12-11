# Fiesta 2026

Juego de la fiesta de fin de año del corporativo (registro previo + concurso en vivo).

## Railway
- Deploy desde este repo (detecta Node y corre `npm start`).
- Volume montado en `/data`.
- Variables: `DATA_DIR=/data` y `ADMIN_KEY=<código secreto>`.

## Rutas
- `/` registro · `/p/<token>` link personal de cada jugador
- `/admin` panel (pide el código; acceso oculto: 5 toques rápidos al logo)
- Imágenes opcionales: `public/assets/logo.webp` y `public/assets/bg.webp`
