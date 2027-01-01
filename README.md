# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups y una estrella fugaz ocasional.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla | Acción |
| ----- | ------ |
| `←` `→` o `A` `D` | Rotar nave |
| `↑` o `W` | Propulsar |
| `S` | Frenar |
| `Espacio` | Disparar / reiniciar |
| `C` | Cambiar skin de la nave |

## Puntuación

| Objetivo | Puntos |
| -------- | ------ |
| Asteroide grande | 20 |
| Asteroide mediano | 50 |
| Asteroide pequeño | 100 |
| Estrella fugaz | 150 |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-ups (aparecen ocasionalmente al destruir asteroides, duración 5 s):
  - `VEL` (cian): velocidad x2
  - `ESC` (verde): escudo que absorbe 1 impacto contra un asteroide o estrella fugaz (destruye la amenaza)
  - `3X` (magenta): disparo triple (3 balas alineadas en línea recta por disparo)
- Estrella fugaz ocasional: cruza la pantalla, otorga puntos y destruye la nave al contacto
- Sistema de skins para cambiar la apariencia de la nave (se recuerda la selección con `C`)
  - Incluye la nave `Morada`: el doble de grande y otorga el doble de puntos al jugar con ella
