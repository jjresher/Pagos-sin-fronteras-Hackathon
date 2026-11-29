# Mapa de pantallas y estados · Fianza Belo

Este mapa asigna los ocho pasos de `demo-script.md` a una superficie y a un estado observable. `/maria` ya tiene Compartir, Reserva y Pagar arriendo conectados a las rutas reales; `/afianzadora` tiene apertura, chat y emisión de fianza conectados, y cada acción está deshabilitada hasta abrir un certificado válido. Los datos visibles en estas vistas son simulados.

| Paso | Ruta y estado | Acción principal / `data-testid` | Evidencia visible |
| --- | --- | --- | --- |
| 1. Solicitud | `/afianzadora`, inicio | Código `access-code` | María freelance, sin codeudor; motivo para revisar otro tipo de evidencia. |
| 2. Nivel y compartir | `/maria`, inicio → selección → consentimiento → código | `maria-share`, luego `share-consent`, `generate-code`, `revoke-code` | Nivel alto, métricas legibles, casillas de alcance, autorización expresa, código y vencimiento. Sin consentimiento no hay código. |
| 3. Verificar | `/afianzadora`, código → cargando → válido o error | `open-certificate`; título en `application-title` («Solicitud de arriendo sin codeudor» → «Solicitud de <titular>») | «Verificado por Belo», vigencia y solo claims autorizados; error para alterado, vencido, revocado o usado. |
| 4. Preguntar | `/afianzadora`, certificado válido → respuesta | `chat-question`, `ask-belo` | Respuesta sobre canon; negativa a pagos por cliente y cualquier dato fuera del alcance. |
| 5. Reserva | `/maria/reserva`, sin reserva → en construcción → completa → bloqueada; cada paso abre un resumen con confirmar/cancelar | `maria-reserve`, luego `start-reserve` → `confirm-reserve`, `start-contribute` → `confirm-contribute`, `start-lock` → `confirm-lock`; `cancel-operation`; estado en `reserve-status`, canon fijo en `reserve-rent` | «Canon del nuevo arriendo» y monto de API, contragarantía a favor de afianzadora, reserva en saldo y estado bloqueado. Cancelar no muta. |
| 6. Fianza | `/afianzadora`, certificado válido → canon → confirmación → emitida o error | `bond-rent-input`, `issue-bond` → `confirm-bond`, `cancel-bond`; resultado en `bond-issued` (`bond-rent`, `bond-fee`), error en `bond-error` | Canon, porcentaje y prima devueltos por API (María: 2 % · $40.000), etiqueta de simulación. Sin reserva bloqueada o con certificado inválido, muestra el error de la API y no emite. Cancelar no envía nada. Con `409 reserve_not_locked` (Simón) muestra `bond-pending` «Pendiente: falta completar y bloquear la reserva», con el nombre del titular y `bond-retry`; no es un rechazo ni menciona pagos tarde. |
| 7. Arriendo | `/maria/arriendo`, resumen → confirmación → pagado (o «Estás al día») | `maria-rent`, luego `start-rent` → `confirm-rent`; `cancel-operation`; estado en `rent-status`, historial en `rent-on-time` | Medio Bre-B, canon de API y un mes adicional en el historial (36 de 36 → 37 de 37). Cancelar no muta. |
| 8. Reuso | `/afianzadora`, código ya usado | `open-certificate` | Rechazo explícito «código ya usado» sin claims. |

**Simón (`/simon`, pasos 9–12 del guion):** recorre las mismas pantallas y `data-testid` que María, con sus datos: nivel Bajo y 30 de 36 pagos a tiempo en `/simon/nivel` (`level-on-time`, `level-late-note`), con la barra `level-on-time-bar`, el texto `level-on-time-pct` («30 de 36 pagos a tiempo (83 %)»), la explicación `level-explanation` (el nivel medio pide al menos el 85 %, según `explainLevel` de `lib/rules.ts`) y `level-reserve` (3 cánones en lugar de 2; no es un rechazo). María ve en las mismas piezas 36 de 36 (100 %), nivel alto y 1 canon. Certificado con `sub: "simon"`, y en `/simon/reserva` la explicación `reserve-shortfall` («te faltan US$1.200») antes de crear. Puede crear la reserva; el botón `start-contribute` ofrece «Apartar US$300» (`contributableUSD`: el menor entre lo que falta y su saldo no apartado) y, tras `confirm-contribute`, muestra `reserve-progress` «US$300 de US$1.500» con barra, `reserve-remaining` «faltan US$1.200» y «Apartado en tu saldo, todavía sin bloquear». Sin dólares disponibles, `reserve-shortfall` explica que podrá seguir cuando reciba más pagos y no hay `start-contribute` ni `start-lock`. Cuando el aporte cubre todo lo que falta (María), el botón dice «Completar reserva». Se entra desde `/` con `entry-simon`. En `/afianzadora`, su certificado muestra «Solicitud de Simón» y la fianza queda en `bond-pending` («Pendiente: falta completar y bloquear la reserva»): los pagos tarde son historial observado y agrandan su reserva, pero no son un rechazo. Las vistas viven en `app/[persona]/` y los perfiles en `app/[persona]/profiles.ts`; otro segmento da 404.

**Tarjeta de saldo del inicio (`/maria`, `/simon`):** `BalanceCard` (`app/[persona]/BalanceCard.tsx`) muestra el desglose de `getBalanceBreakdown`. La cifra grande es el disponible simulado (`balance-available`). Con la reserva bloqueada: «US$0 disponibles», «US$500 bloqueados para tu reserva» con candado (`balance-locked`) y «Saldo total: US$500» (`balance-total`). Completa sin bloquear: «apartados para tu reserva · aún sin bloquear» (`balance-set-aside`). Sin reserva, recién creada o liberada: todo el saldo disponible. `balance-view-reserve` abre el detalle; el ojo (`balance-toggle`) oculta todos los importes de la tarjeta. Si no se puede leer la reserva, solo muestra «Saldo total» y no afirma un disponible. Consultar el saldo no mueve plata.

## Componentes base y adaptación

- `SurfaceCard`: agrupa información de un solo paso. Variante oscura en María y clara en afianzadora.
- `ActionButton` y `ActionLink`: altura mínima de 44 px, foco visible, estado deshabilitado, variantes principal y secundaria.
- `ConfirmPanel`: resumen de una operación con plata, aviso de simulación, error con «Reintentar», y botones confirmar/cancelar. Nada se envía hasta confirmar; cancelar solo cierra el panel.
- `ProgressBar`: barra de un porcentaje calculado en `lib/rules.ts` (`progressPct`), siempre acompañada del mismo dato en texto; opcionalmente marca un umbral.
- `PersonaScreen` y `SummaryRow`: marco de las pantallas internas de María y Simón (regreso, título, pie) y filas etiqueta/valor de los resúmenes.
- `DemoFooter`: aviso fijo «Concepto para Belo · Hackathon 30X · datos simulados» en ambas apps.
- `/maria`: móvil primero a 390 px, fondo casi negro, tarjetas carbón y verde en acciones. Las futuras pantallas internas usarán encabezado con regreso, secciones agrupadas y espacio para la barra inferior sin tapar controles.
- `/afianzadora`: escritorio primero, solicitud y código en columna principal; preguntas y fianza en la secundaria. En móvil se apilan.

## Estados transversales

- Carga: acción deshabilitada y mensaje de espera; no duplicar solicitudes.
- Error: causa comprensible y siguiente acción (corregir código, reintentar o generar otro); jamás revelar movimientos.
- Vacío: explicar qué falta para continuar (autorización, certificado, reserva).
- Confirmación de dinero: resumen previo y botones explícitos de confirmar/cancelar para crear, aportar, bloquear, liberar y pagar. No se envía mutación desde el resumen.
- Accesibilidad: campos con `label`, botones ≥ 44 px, foco visible, contraste AA, estados comunicados con texto y no solo color.

Los textos de botones y estados finales se concretarán en los issues de cada flujo, manteniendo estos identificadores de Playwright.
