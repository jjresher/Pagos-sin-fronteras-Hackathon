# Entrega final · Fianza Belo

Lista de comprobación para la entrega en HackRadar (issue #17). Una persona opera la entrega; otras dos verifican enlaces y respaldo (ver `plan-implementacion.md`, T15).

- **Cierre oficial:** domingo 29 de noviembre de 2026, 12:00 (hora de Bogotá), según el brief (`context.md`, sección 1).
- **Objetivo del equipo:** enviado y confirmado antes de las **11:30**, para tener 30 minutos de margen.
- **Congelamiento** desde las 06:00 del domingo: solo arreglos de fallas de la demo, con aprobación (`METODOLOGIA_GITHUB.md`).

## Enlaces que se envían

Llenar al comprobar cada uno en una ventana de incógnito, desde un navegador distinto al de quien lo preparó.

| Entregable | Enlace | Comprobado por | Hora |
| --- | --- | --- | --- |
| Demo pública | https://pagos-sin-fronteras-hackathon.vercel.app | | |
| Repositorio público | https://github.com/jjresher/Pagos-sin-fronteras-Hackathon | | |
| Video del pitch (3 min, issue #54) | _pendiente_ | | |
| Pitch (presentación o documento, si HackRadar lo pide) | _pendiente_ | | |
| Commit entregado (`git tag entrega`) | _pendiente_ | | |

## 1. Bloqueantes antes de enviar

- [ ] **Datos reales en el repositorio público.** `docs/references/belo-mobile/*.jpeg` son capturas de la cuenta real de una persona del equipo (nombre, belotag y foto), y están en `develop` y `main` desde el commit `ec386b5`. `docs/visual-review-27.md` ya pide sacarlas, también del historial de git, antes de publicar el repo, y el repo ya es público. El brief prohíbe datos reales. Lo decide y lo hace el equipo:
  1. Guardar las capturas fuera del repo.
  2. Borrarlas del árbol en un PR, junto con los enlaces de `docs/references/belo-mobile/README.md` que apuntan a ellas.
  3. Reescribir el historial (por ejemplo `git filter-repo --path docs/references/belo-mobile --invert-paths`) y hacer *force push* de `develop` y `main`. Esto rompe las ramas locales de todos y la metodología lo prohíbe salvo que el equipo lo pida explícitamente: coordinarlo y avisar en el grupo antes.
  4. Revisar que no queden copias en PR, forks o issues, y que las capturas «antes» de `docs/screenshots/issue-27/` sigan con los datos tapados.
- [ ] **Release a producción (#15).** Hoy `main` y la URL pública están en el PR #35: `/simon` responde 404 y faltan los cambios de #40 a #51. Hay que abrir el PR de release de `develop` a `main` con CI y e2e en verde y obtener la aprobación explícita del equipo.
- [ ] **Variables en Vercel (producción):** `CERT_PRIVATE_KEY_PEM`, `CERT_PUBLIC_KEY_PEM`, `DEMO_MODE=true`, `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`. Upstash es necesario porque las instancias de Vercel no comparten memoria. `GEMINI_API_KEY` es opcional. Comprobar que ninguna aparece en el repo, en respuestas ni en logs.

## 2. Comprobación en producción

Después del release, con «Reiniciar demo»:

- [ ] Los 8 pasos de María (`demo-script.md`) en móvil (390 px) y escritorio, de punta a punta, incluida la fianza al 2 % · $40.000 y el «código ya usado».
- [ ] La comparación de Simón: 30 de 36, certificado que abre con «Solicitud de Simón» y fianza «Pendiente».
- [ ] La tarjeta de saldo de María muestra «US$0 disponibles» y «US$500 bloqueados» después del bloqueo.
- [ ] El chat responde las dos preguntas del guion sin red (`DEMO_MODE=true`).
- [ ] «Reiniciar demo» deja todo como en el seed y el recorrido se repite.
- [ ] Al terminar, «Reiniciar demo» otra vez, para que el jurado empiece desde cero.

## 3. Materiales

- [ ] Video del pitch de 3 minutos renderizado con `video/` (ver `video/README.md`), revisado de principio a fin a 1080p, subido como no listado y con enlace probado en incógnito.
- [ ] Pitch ensayado y cronometrado (menos de 3:00), sin afirmar alianzas ni garantías legales.
- [ ] README revisado por alguien que no lo escribió.

## 4. Envío

- [ ] `git status` limpio en el commit de entrega y `git tag entrega && git push origin entrega` sobre el commit de `main` desplegado.
- [ ] Formulario de HackRadar con los enlaces de la tabla, revisados uno por uno antes de enviar.
- [ ] Captura de pantalla de la confirmación de recepción, compartida en el grupo y anotada en el issue #17.

## Plan de respaldo

| Si falla… | Hacer |
| --- | --- |
| La URL pública | Presentar con `npm run dev` y `DEMO_MODE=true` en un portátil ya preparado (dependencias instaladas, llaves en `.env.local`, Chromium para la e2e) y mostrar el video. |
| Upstash | Sin sus variables, el estado vive en memoria: correr la demo local, que no lo necesita. No prometer persistencia remota sin comprobarla. |
| Gemini o la red durante la demo | `DEMO_MODE=true` responde el guion desde la caché; las preguntas libres responden con plantillas. |
| La red al enviar | Enviar desde otro dispositivo o con datos móviles. Otra persona del equipo tiene los enlaces listos para enviar si la primera no puede. |
| El video | Mostrar la demo en vivo; si tampoco hay demo, recorrer las capturas de `docs/screenshots/`. |
| Algo se rompe en `main` | Avisar en el grupo, revertir el PR culpable con `git revert` y desplegar de nuevo. No hacer cambios nuevos durante el congelamiento. |
