# Video del pitch · Fianza Belo (issue #54)

Pitch animado de **3:00**, 1920×1080 a 30 fps, compuesto con [Remotion](https://www.remotion.dev/) a partir de las fuentes de verdad en `docs/references/pitch/`:

- `Fianza_Belo_Pitch.pptx`: las 9 diapositivas. `scripts/extract-pptx.mjs` lee cada forma, texto, color e ícono con su posición, y la composición las vuelve a dibujar en React: es editable y respeta el diseño.
- `Guion_Pitch_Fianza_Belo.md`: el orden, los tiempos de cada diapositiva (`_0:08–0:30 · …_`) y la narración. Los subtítulos y las animaciones salen de ese texto.
- Diapositiva 6: grabación real de la app (`video/recording/`), no una simulación.

El storyboard está en [`STORYBOARD.md`](STORYBOARD.md).

## Comandos

Desde `video/` (tiene su propio `package.json`; no forma parte del build de la app):

```bash
npm ci
npm run extract    # PPTX + guion → src/slides.generated.json y public/pptx/
npm run studio     # vista previa editable en el navegador
npm run render     # → out/fianza-belo-pitch.mp4 (H.264)
```

La grabación de la diapositiva 6 se hace desde la raíz del repositorio, con la app real en `DEMO_MODE=true`:

```bash
npm run video:record   # → video/public/demo/demo-slide6.webm y demo-slide6.json
```

Sin grabación, la diapositiva 6 muestra un aviso «Grabación de la demo pendiente»; no se debe renderizar el video final así.

## Cómo está armado

- `src/Pitch.tsx`: una escena por sección del guion, en el orden del PPTX, con fundido de 12 cuadros entre escenas. La duración total es la del guion (3:00).
- `src/Slide.tsx`: dibuja la diapositiva al 90 % para dejar abajo la franja de subtítulos. Cada tarjeta aparece cuando la narración dice su palabra clave (`src/cues.ts`); lo demás entra en orden de lectura.
- `src/Captions.tsx`: subtítulos de la narración, partidos en frases y repartidos por cantidad de palabras dentro del tiempo de cada diapositiva. Abajo, fijo: «Concepto para Belo · Hackathon 30X · datos simulados».
- `src/DemoScene.tsx`: 5 s de la diapositiva 6 y después la grabación (María o Simón a la izquierda, afianzadora a la derecha), con los subtítulos de `demo-slide6.json`. Si la grabación dura más que su espacio, se reproduce hasta 1,15× más rápido en vez de cortar pasos.

## Audio y licencias

- El video **no tiene audio**: no usa música, efectos ni voces. Los subtítulos llevan la narración completa, para que se entienda sin sonido. Si el equipo graba la voz, se agrega como `<Audio>` en `src/Pitch.tsx` con los mismos tiempos del guion.
- Fuente: Arial (la del tema del PPTX), del sistema.
- Íconos e imágenes: los que trae el PPTX del equipo.
- Remotion se usa bajo su licencia gratuita para personas y empresas de hasta 3 empleados (el equipo son 3 personas en una hackathon). Ver https://www.remotion.dev/license.

## Qué no va en el repositorio

`out/`, `public/pptx/` y los videos de `public/demo/` se generan y están en `.gitignore`. El MP4 final se publica fuera del repo (enlace no listado) y se anota en `docs/entrega.md`.
