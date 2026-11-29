# Plan del equipo (para nosotros, no para Claude)

Equipo Inteligencia Artesanal: Juan José Restrepo, Jacobo Zuluaga, Juan José Gil Giraldo.
Entrega en HackRadar: **domingo 29 de noviembre, 12:00 m.** Entregar antes de las 11:30.

## Reparto
| Persona | Parte | Carpetas |
| --- | --- | --- |
| A | Datos, métricas, certificado, API | `lib/`, `app/api/`, `scripts/` |
| B | App de María y Simón | `app/[persona]/`, `components/` |
| C | Portal de la afianzadora e IA | `app/afianzadora/`, `lib/ai/`, `app/api/chat/` |

A va primero: sube `lib/types.ts` y los mocks de las rutas para desbloquear a B y C.

## Primer prompt de cada persona en Claude Code
- **A:** "Crea el esqueleto del proyecto según CLAUDE.md (Next.js, TypeScript estricto, Tailwind, Vitest, Playwright y los scripts de package.json). Luego crea `lib/types.ts` desde `docs/contracts.md`, mocks de todas las rutas y `lib/data/source.ts`. Abre un PR hacia `develop`; no subas directamente a `main`."
- **B:** "Construye las pantallas Mi nivel y Compartir de `/maria` usando los mocks. Sigue `docs/demo-script.md`."
- **C:** "Construye la pantalla Abrir con código de `/afianzadora` con mocks, y el cliente de Gemini en `lib/ai/` con las herramientas restringidas, la caché de demo y las pruebas de preguntas maliciosas."

Usen modo plan (Shift+Tab) en tareas grandes y `/clear` entre tareas distintas.

## Cronograma
| Cuándo | Qué | Hecho cuando |
| --- | --- | --- |
| Vie 21–22 | Repo, Vercel, esqueleto, `types.ts` y mocks | URL pública; B y C trabajan con mocks |
| Vie 22–01 | A: seed, métricas, firma · B: Mi nivel y Compartir · C: Abrir con código y cliente de Gemini | Pruebas de métricas y firma en verde |
| Sáb 8–14 | A: rutas reales, store, reglas · B: Reserva y Pagar · C: chat y emisión de fianza | Cada pieza funciona con el seed |
| Sáb 14–20 | Integración, pruebas de la IA, Playwright | Demo completa desplegada |
| Sáb 20–24 | Pulido, `DEMO_MODE`, selector de país si hay tiempo | Demo sin errores tres veces seguidas |
| Dom 6–10 | **Congelamiento.** Errores, video, README, ensayo del pitch | Video y pitch listos |
| Dom 10–11:30 | Entrega | Enviado en HackRadar |

## Checklist de entrega
- [ ] Repo público con README (problema, solución, cómo correrlo, qué es simulado, reglas legales).
- [ ] URL de Vercel funcionando, también en `DEMO_MODE`.
- [ ] Video de respaldo de la demo (2 min).
- [ ] Pitch de 3 min: problema → María → demo → por qué es legal y distinto → afianzadoras → siguiente paso para Belo. Un dueño desde el sábado en la tarde.
- [ ] Belotags registrados en Equipos, si tienen cuenta.

## Construye en Público
Etiquetar a 30X y @makers_fellowship, #Hackathon30X, mandar cada link al grupo de WhatsApp (hasta el martes 1 de diciembre).
Vie: el problema · Sáb mañana: arquitectura · Sáb tarde: lo que falló · Sáb noche: la IA que no toca los números · Dom: video de 60 s · Lun/Mar: cierre.
