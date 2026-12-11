# La Gran Peda Corporativa 2026

Registro previo + concurso en vivo (6 rondas) para la fiesta del corporativo.

## Links
| Qué | Link | Quién |
|---|---|---|
| Registro / link personal | `fiesta.kritech.mx` y `fiesta.kritech.mx/<apodo>` | Todos |
| App del juego | `fiesta.kritech.mx/play` (los links personales llegan solos cuando el juego está en vivo) | Jugadores |
| Pantalla gigante | `fiesta.kritech.mx/pantalla` (clic para activar sonido · tecla F pantalla completa · tecla M silencio) | Laptop del proyector |
| Presentador | `fiesta.kritech.mx/elias` (código `HOST_KEY`) | Elias |
| Control total | `fiesta.kritech.mx/control` (código `ADMIN_KEY`) | Yshai |
| Registros, PINs, contenido | `fiesta.kritech.mx/admin` (o 5 toques al logo) | Yshai |

## Railway
- Servicio `fiesta`, Volume en `/data`, variables `DATA_DIR=/data`, `ADMIN_KEY`, `HOST_KEY`.
- Todo (registros, fotos, puntos, en qué paso va el juego) vive en `/data`: si el servidor se reinicia, el juego sigue donde iba.

## Pruebas
- `node tools/sim.js http://localhost:3000 <ADMIN_KEY> personas.json` juega la fiesta completa con jugadores simulados.
- En el control (admin) hay botón de **+20 bots** para ensayar con la pantalla llena, y **Borrar juego** para dejar todo en cero (los registros se quedan).
