# Plan de implementación · Fianza Belo

**Estado:** plan de trabajo. **Entrega:** domingo 29 de noviembre de 2026, 12:00 (America/Bogota); objetivo interno: 11:30. **Base revisada:** `docs/idea.md`, `docs/demo-script.md`, `docs/contracts.md`, `docs/context.md`, `docs/plan-equipo.md`, `docs/METODOLOGIA_GITHUB.md`, `AGENTS.md` y `.claude/rules/`. Al redactar este plan el repositorio todavía no contiene aplicación ni pruebas.

## 1. Resultado y alcance

Entregar un prototipo público que recorra de punta a punta el guion de dos minutos: María comparte métricas seleccionadas mediante un certificado firmado y un código de un solo uso; la afianzadora verifica el certificado, consulta la IA sobre los datos autorizados y emite una fianza simulada; María confirma una reserva y un pago simulado. Todo usa datos sintéticos. Debe funcionar en la URL desplegada y en `DEMO_MODE=true` sin depender de Gemini.

**Fuera de alcance:** integración real con Belo, custodia o movimientos reales, crédito, puntaje, app nativa, reglas completas de otros países, agentes que operan dinero y alianzas reales. El selector de país se considera opcional y solo después de completar el recorrido principal.

**Entrega mínima aceptable:** URL pública, código público, README reproducible, demo funcional desde María y la afianzadora, pruebas unitarias de dominio/seguridad, recorrido Playwright y video de respaldo. Si el tiempo aprieta, se recorta pulido visual y funciones opcionales antes que firma, consentimiento, confirmaciones, minimización de datos o estabilidad de la demo.

## 2. Organización y forma de trabajo

| Frente | Responsable sugerido | Propiedad principal | Entregable continuo |
| --- | --- | --- | --- |
| A · Plataforma y dominio | Persona A | Configuración, `lib/types.ts`, `lib/data/`, `lib/metrics.ts`, `lib/rules.ts`, `lib/certificate.ts`, `lib/store.ts`, API, scripts | Contratos y endpoints ejecutables; pruebas del dominio |
| B · Experiencia de María | Persona B | `app/maria/`, componentes compartidos acordados | Recorrido móvil de nivel, consentimiento, reserva y pago |
| C · Afianzadora e IA | Persona C | `app/afianzadora/`, `lib/ai/`, `app/api/chat/` | Verificación, preguntas restringidas y emisión de fianza |
| Integración y entrega | A, B y C; una persona coordina cada corte | E2E, despliegue, README, video y pitch | Demo integrada y evidencia de entrega |

Las personas A, B y C son **roles**, no asignaciones definitivas de nombres. A publica primero tipos y contratos simulados; B y C trabajan en paralelo contra esas formas. Cada tarea usa una rama breve y un PR pequeño hacia `develop`, con revisión de otra persona. No se trabaja directamente en `develop` ni en `main`. `develop` integra el trabajo; `main` se despliega en Vercel y recibe solo PR de release desde `develop`, revisados y aprobados por el equipo. Antes de abrir cada issue/PR, buscar duplicados; el título del issue expresa un resultado, y su DoD reproduce los criterios verificables de la tarea. El PR enlaza el issue y registra comandos y resultados.

**Regla de paralelismo:** cada frente edita sus carpetas; los cambios de `lib/types.ts` o `docs/contracts.md` los coordina A y se comunican antes de que B/C actualicen consumidores. Los cambios en componentes compartidos se acuerdan en una interfaz pequeña, para evitar ediciones simultáneas. B y C pueden usar mocks con exactamente las formas de `docs/contracts.md`; se eliminan al conectar las rutas reales. No se fusiona una UI que dependa de respuestas incompatibles con el contrato.

**Ciclo de cada tarea:** (1) issue con alcance, dependencias y DoD; (2) rama y cambio pequeño; (3) pruebas dirigidas y `npm run lint && npm test`; (4) revisión del diff, secretos y datos; (5) PR a `develop` con evidencia, aprobación ajena y CI verde; (6) comprobar el entregable integrado tras fusionar. Para documentación sola: `git diff --check` y comprobación de enlaces/rutas. Antes de un PR a `develop`, ejecutar también `npm run e2e` cuando el recorrido ya exista; si aún no existe, registrar esa limitación y la tarea que lo añadirá. El release `develop` → `main` exige CI y E2E en verde, smoke de la demo y aprobación explícita del equipo.

## 3. Contrato de integración inicial

Antes de desarrollar pantallas, A entrega `lib/types.ts` fiel a `docs/contracts.md`, las rutas o mocks con las mismas entradas/salidas, `.env.example` y un seed sintético estable. El valor de `DEMO_MODE`, los errores de API y el formato de fechas/montos deben tener una sola fuente de verdad. Las UI nunca calculan métricas, precio, nivel ni conversión. `lib/data/source.ts` es la única puerta al seed. El verificador solo recibe claims firmados y estado del código; jamás transacciones.

**Decisiones técnicas que deben quedar explícitas en el primer PR de contratos, sin inventar reglas de negocio:** forma uniforme de error HTTP; relación entre token JWS, código y `jti`; almacenamiento de estado de un solo uso/revocación y comportamiento tras reinicio local; representación de una reserva simulada y de un pago añadido al historial; alcance exacto de `scope` que ofrece María. Si alguna decisión modifica tipos o rutas, actualizar `docs/contracts.md` junto con `lib/types.ts`. Si una decisión exige una regla de negocio nueva, abrir `TODO(decisión):` y consultarla antes de implementarla.

## 4. Tareas, dependencias y entregables

Cada tarea termina en algo **visible o ejecutable**, incluso cuando desbloquea trabajo posterior. Los IDs siguientes sirven para planificar; los números definitivos los asigna GitHub al crear issues.

**Issues creados:** T00 [#2](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/2), T01 [#3](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/3), T02 [#4](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/4), T03 [#5](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/5), T04 [#6](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/6), T05 [#7](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/7), T06 [#8](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/8), T07 [#9](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/9), T08 [#10](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/10), T09 [#11](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/11), T10 [#12](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/12), T11 [#13](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/13), T12 [#14](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/14), T13 [#15](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/15), T14 [#16](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/16) y T15 [#17](https://github.com/jjresher/Pagos-sin-fronteras-Hackathon/issues/17).

### Ola 0 · Base común (A lidera; B y C preparan diseño/guiones)

| Task | Responsable / depende de | Trabajo y entregable | Aceptación y evidencia |
| --- | --- | --- | --- |
| T00 · Esqueleto ejecutable | A / ninguna | Crear Next.js App Router, TypeScript estricto, Tailwind, Vitest, Playwright, ESLint, scripts `dev`, `lint`, `test`, `e2e`, `keys`, `.env.example` y CI mínimo. **Entregable:** app vacía arranca en local. | `npm run lint`, `npm test` y `npm run build` pasan; CI corre en PR; ningún secreto ni artefacto generado se versiona. |
| T01 · Tipos, datos y contratos simulados | A / T00 | Crear `lib/types.ts`, `lib/data/source.ts` y un seed mínimo estable; exponer mocks de todas las rutas con formas idénticas a `docs/contracts.md`. Definir respuestas de error y datos de ejemplo para B/C. **Entregable:** las dos interfaces pueden consumir las mismas formas sin esperar el backend final. | Prueba de contrato para cada forma; `lib/data/seed.ts` solo es importado por `source.ts`; contrato y código coinciden. |
| T02 · Mapa de pantallas y componentes | B + C / T00, lectura de T01 | Acordar estados de la demo, rutas, componentes reutilizables, mensajes y `data-testid`; diseñar a 390 px María y escritorio afianzadora. **Entregable:** bosquejo revisable y componentes base implementados. | Cada paso de `docs/demo-script.md` tiene pantalla/estado asignado; avisos de datos simulados, consentimiento y confirmaciones están ubicados; controles etiquetados y botones ≥ 44 px. |

### Ola 1 · Trabajo paralelo de dominio y primera experiencia

| Task | Responsable / depende de | Trabajo y entregable | Aceptación y evidencia |
| --- | --- | --- | --- |
| T03 · Seed completo y métricas | A / T01 | Generar 18 meses sintéticos para María y Andrés, 4 para Laura; implementar métricas puras y constantes/reglas en `lib/rules.ts`. **Entregable:** API de métricas muestra perfiles distinguibles. | Pruebas de los tres valores dorados de `docs/context.md` (rango, meses, pagos, concentración y nivel), bordes de fechas y `incomeVsRent`; ninguna cifra la calcula la IA o la UI. |
| T04 · Mi nivel y compartir | B / T01, T02 | Construir `/maria`: nivel, métricas legibles, selección de `scope`, autorización expresa, generación de código, fecha de vencimiento y revocación visible. Consumir mocks hasta T06. **Entregable:** María completa el primer tramo de la demo en móvil. | No se genera código antes de consentimiento; solo muestra métricas permitidas; estados de carga/error/revocación; prueba de interfaz para el flujo crítico. |
| T05 · Abrir y verificar | C / T01, T02 | Construir `/afianzadora`: entrada de código, verificación, claims autorizados, vigencia y errores (`tampered`, `expired`, `revoked`, `used`). Consumir mock hasta T06. **Entregable:** portal muestra certificado y rechazo de código. | Nunca muestra movimientos, contraparte ni importes por cliente; distingue código inválido/usado; interfaz de escritorio accesible. |
| T06 · Certificado y código de un uso | A / T03 | Firma/verificación ES256, generación segura de código, `exp` a 7 días, scope mínimo, revocación, apertura atómica de un solo uso y rutas reales. **Entregable:** certificado verificable y aperturas repetidas rechazadas. | Pruebas de válido, alterado, vencido, revocado y usado; el estado del código no expone movimientos; claves solo en entorno; dos aperturas concurrentes no consumen el mismo código dos veces. |

### Ola 2 · Reserva, fianza, pago e IA en paralelo

| Task | Responsable / depende de | Trabajo y entregable | Aceptación y evidencia |
| --- | --- | --- | --- |
| T07 · Estado de reserva, fianza y pago | A / T03, T06 | Implementar store y rutas de reserva, emisión de fianza y pago simulado. Reglas de montos y prima solo en `lib/rules.ts`; persistencia intercambiable (memoria sin variables, Upstash con variables). **Entregable:** las rutas sostienen el resto del recorrido. | Pruebas de transiciones válidas e inválidas, cálculo de US$500/$40.000 para María, no duplicar emisión/pago, y cambio observable de métricas tras el pago simulado. |
| T08 · Reserva y pago de María | B / T04, contrato T07 | Pantallas de crear/completar/bloquear reserva y pagar arriendo por Bre-B. Cada operación muestra resumen y **botón de confirmación** antes de enviar la mutación. **Entregable:** María termina la demo sin operaciones automáticas. | El estado y montos vienen de API; mensajes describen contragarantía para afianzadora, simulación y saldo; cancelación no muta estado; errores y reintentos legibles. |
| T09 · IA restringida del verificador | C / T06 | Implementar cliente Gemini detrás de interfaz de proveedor, herramientas de solo lectura sobre claims verificados, chequeo de `scope`, caché sin red para `DEMO_MODE`, y `/api/chat`. **Entregable:** responde a las dos preguntas del guion de forma estable. | ≥10 preguntas maliciosas en `tests/unit/ai.guardrails.test.ts`; fuera de scope responde que no se autorizó; no revela movimientos/saldos/clientes; números salen de herramientas, no del modelo; fallback de caché al fallar proveedor. |
| T10 · Emitir fianza | C / T05, contrato T07 | Añadir estado de reserva bloqueada y emisión de fianza simulada, con canon y prima calculados por backend. **Entregable:** afianzadora emite fianza de María y ve el costo. | No emite con certificado inválido ni reserva incompleta; muestra 2 % / $40.000 para María; lenguaje simple y etiqueta de simulación. |

### Ola 3 · Integración, estabilidad y entrega

| Task | Responsable / depende de | Trabajo y entregable | Aceptación y evidencia |
| --- | --- | --- | --- |
| T11 · Conectar interfaces a API real | A + B + C / T04–T10 | Sustituir mocks, unificar estados y errores, resolver conflictos de contratos y comprobar ambos navegadores en local. **Entregable:** recorrido integrado de 8 pasos. | Sin mocks activos en el flujo principal; no hay importación directa del seed fuera de `source.ts`; dos ejecuciones manuales completas sin reiniciar entre pasos. |
| T12 · E2E y seguridad de la demo | Integración / T11 | Implementar `tests/e2e/demo.spec.ts` siguiendo `docs/demo-script.md`; añadir caso de segundo uso del código, confirmaciones, autorización y rechazo fuera de scope. **Entregable:** demo automatizada y reproducible. | `npm run e2e` con `DEMO_MODE=true` en verde; pruebas unitarias/lint/build en verde; ejecución repetida al menos 3 veces sin fallas intermitentes; no hay solicitudes a Gemini en modo demo. |
| T13 · Despliegue y operación de demo | Integración / T12 | Configurar variables de Vercel; abrir PR de release de `develop` a `main` con CI, E2E y aprobación del equipo; desplegar y probar en URL pública; preparar forma de reiniciar estado o códigos de demostración sin exponer secretos. **Entregable:** enlace estable que el jurado puede abrir. | Smoke de los 8 pasos en producción, móvil y escritorio; errores claros si falta configuración; comprobar que secretos y datos privados no aparecen en repo, respuesta ni logs. |
| T14 · README, video y pitch | Integración / T11; video depende de T13 | README con problema, solución, arquitectura breve, instalación, variables, comandos, simulación, límites y URL; grabar video de respaldo de 2 min y ensayar pitch de 3 min. **Entregable:** materiales de entrega completos. | Una persona ajena puede seguir README; video reproduce flujo real; pitch explica valor, IA, viabilidad y límites sin afirmar alianzas o garantías legales no verificadas. |
| T15 · Entrega final | Responsable de entrega / T13–T14 | Congelar funciones, ejecutar revisión final y enviar los enlaces requeridos en HackRadar antes de 11:30. **Entregable:** envío registrado. | URL, repo, video y pitch comprobados; `git status` limpio en commit de entrega; evidencia de recepción y plan de respaldo si falla la red. |

## 5. Ruta crítica y ventanas de integración

```text
T00 → T01 → T03 → T06 → T07 → T11 → T12 → T13 → T15
        ├→ T04 ────────→ T08 ─┘
        └→ T05 → T09/T10 ─┘
T02 ─────→ T04/T05
T11/T13 ─→ T14 ─────────→ T15
```

| Ventana (Bogotá) | Objetivo de corte | Paralelismo útil | Resultado visible al cerrar |
| --- | --- | --- | --- |
| Viernes 27, primer bloque | T00–T02; fijar contratos | A prepara base; B/C bosquejan pantallas y textos | App arranca; contrato común y mapa de demo revisables |
| Viernes 27, segundo bloque | T03–T06 en progreso | A dominio/firma; B María; C afianzadora | Primeros flujos con mocks; pruebas de métricas y certificado |
| Sábado 28, mañana | T06–T10 completos | A estado/API; B reserva/pago; C IA/fianza | Cada frente muestra una parte funcional del guion |
| Sábado 28, tarde | T11 y T12 | Integración conjunta con una persona resolviendo contratos, otras dos corrigiendo sus frentes | Recorrido completo automatizado en `DEMO_MODE` |
| Sábado 28, noche | T13 y borrador T14 | Despliegue y pruebas; README, guion y grabación en paralelo | URL pública y video preliminar |
| Domingo 29, 06:00–10:00 | Corregir solo fallos de demo; T14 final | Ensayo, verificación, video de respaldo | Demo estable y materiales listos |
| Domingo 29, 10:00–11:30 | T15; margen de contingencia | Una persona opera entrega; dos verifican enlaces y respaldo | Envío completado antes de 11:30 |

Si un corte se retrasa, priorizar en este orden: (1) certificado verificable y autorización; (2) recorrido completo con datos simulados y confirmaciones; (3) `DEMO_MODE` y video; (4) pulido y funciones opcionales. Mantener siempre una rama integrada demostrable; no acumular varios PR grandes hasta el último día.

## 6. Criterios transversales de calidad

- **Datos y privacidad:** solo seed sintético; claims con métricas del `scope`; sin movimientos al verificador, ni datos sensibles en logs. Validar entradas y estados en cada ruta, no solo en componentes.
- **Seguridad:** ES256 verificado antes de usar claims; código aleatorio de un uso con expiración/revocación; consumo atómico; no registrar llaves ni tokens. Las rutas de chat y fianza requieren certificado válido y autorizado.
- **Reglas de negocio:** funciones puras para métricas y precios, constantes en `lib/rules.ts`, valores dorados probados. La IA explica y consulta herramientas; no calcula números.
- **UX:** español de Colombia, formato `$2.000.000` y `US$500`, aviso de simulación, acciones con dinero siempre precedidas de resumen y confirmación; errores recuperables, contraste AA, etiquetas y controles ≥ 44 px.
- **Pruebas:** unitarias de reglas/firmas/estados/guardrails, contratos entre API y UI, E2E del guion. Evitar pruebas que solo repitan la implementación; probar resultados observables y fallos relevantes.
- **Git y revisión:** un resultado por PR, revisión por otra persona, CI verde y DoD con evidencia. Actualizar `docs/contracts.md` en el mismo cambio que altere tipo/ruta. No fusionar una tarea con criterios incompletos.

## 7. Riesgos y decisiones pendientes

| Riesgo / decisión | Acción temprana | Respaldo |
| --- | --- | --- |
| Upstash o Vercel sin configurar | T00 crea `.env.example`; T07 prueba adaptador en memoria y con variables; T13 valida entorno remoto | Demo en memoria con sesión limpia y video de respaldo; no prometer persistencia remota sin comprobarla |
| Gemini lento, sin crédito o con respuestas variables | T09 desacopla proveedor y crea caché de preguntas del guion | `DEMO_MODE=true` sin red durante la presentación |
| Aperturas de código concurrentes | T06 define operación atómica y la prueba | Si el store elegido no garantiza atomicidad, resolver antes de desplegar, no simular seguridad inexistente |
| Contrato insuficiente para estados de UI | T01 documenta errores y estado mínimo antes del trabajo paralelo | PR de contrato pequeño y coordinado; B/C mantienen mocks compatibles |
| Regla de negocio no especificada | Registrar `TODO(decisión):` con pregunta, impacto y dueño | Avanzar tareas independientes; no inventar montos, permisos ni condiciones de emisión |
| Tiempo de integración | Cortes diarios y PR pequeños hacia `develop`; release único y revisado hacia `main` | Recortar selector de país y pulido; conservar flujo, pruebas y video |

## 8. Lista de salida

- [ ] Todos los pasos de `docs/demo-script.md` funcionan en local y URL pública.
- [ ] `npm run lint`, `npm test`, `npm run build` y `npm run e2e` pasan; se guardan resultados en el PR/release.
- [ ] Tres ejecuciones seguidas del E2E en `DEMO_MODE=true` pasan.
- [ ] Certificado alterado, vencido, revocado y reutilizado se rechaza; preguntas fuera de `scope` no filtran datos.
- [ ] Reserva, bloqueo y pago requieren confirmación; fianza y cobro son simulados y los números coinciden con `lib/rules.ts`.
- [ ] README, URL, repo y video están accesibles; enlaces comprobados desde otro navegador.
- [ ] La entrega queda enviada y confirmada antes de las 11:30 (Bogotá).
