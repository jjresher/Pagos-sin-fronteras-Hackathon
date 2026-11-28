# Contexto completo del proyecto

Todo lo que sabemos y decidimos antes de construir. Léelo cuando necesites entender el porqué de una regla, preparar el pitch o responder al jurado. Las instrucciones para programar están en `CLAUDE.md` y `.claude/rules/`.

## 1. El hackathon
- **Evento:** Hackathon 30X × Makers, edición noviembre 2026 (plataforma HackRadar: hackradar.30x.com). Equipo: Inteligencia Artesanal (Juan José Restrepo, Jacobo Zuluaga, Juan José Gil Giraldo).
- **Fechas:** kickoff viernes 27 nov 5:00 p. m.; entrega **domingo 29 nov 12:00 m.** (hora Colombia).
- **Reto:** Belo · Plata sin fronteras. "Construye una solución para mover, guardar y usar plata entre países de Latinoamérica de forma más barata, rápida y segura, también para quien nunca tuvo banco."
- **A quién le sirve (según el brief):** migrantes, freelancers, trabajadores remotos, familias que mueven plata entre países y personas fuera del sistema bancario.
- **Ideas sugeridas por Belo:** pagos entre países; finanzas para quien no tiene banco ("ayudar a alguien sin historial bancario a ahorrar, pedir un crédito o invertir"); seguridad sin fricción; primera vez con dólares digitales.
- **Qué entra:** prototipos funcionales con datos simulados o servicios públicos.
- **Qué no entra:** datos reales de usuarios, evadir controles regulatorios, agentes que operen solos con la plata (eso es del reto Banca agéntica).
- **Entregable:** pitch, demo (flujo completo desde la persona) y repositorio público.
- **Criterios (escala 1 a 5; top 10 de cada reto pasa a la final; se compite solo dentro del reto):**
  - Impacto en el reto 30 %: ¿resuelve el problema real del sponsor?
  - Innovación 20 %: ¿va más allá de lo obvio y usa la IA con intención?
  - Viabilidad técnica 20 %: ¿funciona de punta a punta?
  - Viabilidad de implementación 20 %: ¿Belo podría llevarlo a producto o probarlo pronto?
  - Presentación 10 %.
- **Documentos de trabajo del reto:** solo el video de la sesión de Belo y el enlace para descargar la app. **No hay MCP ni API de Belo para este reto** (la documentación del MCP es del reto Banca agéntica y es privada).
- **Beneficios:** hasta USD 300 en Google Cloud, descuento en Lovable Pro, un mes de Sol AI Plus.
- **Reto extra Construye en Público:** publicar en redes, etiquetar a 30X y @makers_fellowship, #Hackathon30X, mandar links al grupo de WhatsApp hasta el martes 1 dic.

## 2. Lo que dijo Belo (charla de Ari Lara, Product Design Lead, sesión técnica del 24 nov)
- Lema: "el dinero no tiene que tener fronteras". Filosofía: esconder la complejidad (cripto, agentes) para que el usuario no tenga que entenderla.
- Su reto diario: "ser un ecosistema financiero más allá de un pasamanos".
- Usuarios: migrantes, freelancers, trabajadores remotos, viajeros. Mencionó explícitamente a migrantes y freelancers.
- Productos: cuentas en USD y EUR; recibir de PayPal, Payoneer, Deel, Wise; cambio sin comisión entre monedas latinoamericanas; envíos a más de 50 países; tarjeta; pagos con QR y PIX; link de cobro desde EE. UU. (llega en menos de 10 s, sin costo); dólares digitales y rendimientos (hasta 10 % en USDT); belotag gratis e instantáneo; compra automática programada; gift cards.
- Viene: créditos e inversiones; banca agéntica (MCP).
- Cifras: ~3,6 millones de usuarios registrados, ~2,5 millones verificados, 110 millones de transacciones, 810.000 tarjetas, ~5 años operando.
- Pidió partir de un problema real y doloroso, no de la tecnología, y no temer equivocarse.
- **No mencionó** historial crediticio, verificación de ingresos ni garantías: Belo no tiene nada parecido a Fianza Belo.
- La expositora del kickoff pidió no hacer algo muy parecido a lo que Belo ya hace, y "elevar" la app.

## 3. El problema, país por país
Patrón en los seis mercados: ingresos de 2 a 4 veces el canon demostrados con nómina + fiador o garantía + consulta a central de riesgo. Al independiente le piden más papeles; al que cobra del exterior, papeles que no existen.

| País | Ingreso exigido | Fiador o garantía | Al independiente | Alternativa hoy |
| --- | --- | --- | --- | --- |
| Colombia | 2× canon | Codeudor con finca raíz en la misma ciudad | Extractos de 3 a 6 meses | Afianzadoras (Unifianza, El Libertador), prima ≈ 3–5 % mensual del canon |
| Argentina | 3× alquiler | Garantía propietaria, seguro de caución o fianza | Constancia ARCA, 3 pagos del impuesto, certificación de contador | Seguro de caución |
| Brasil | ≈ 3× aluguel | Fiador, seguro fiança, caução (máx. 3 meses) o fondo | Declaración de renta, extractos | Seguro fiança (8–12 % anual), fiança de QuintoAndar |
| México | Comprobantes de ingresos | Aval con inmueble en la misma ciudad + depósito 1–2 meses | Estados de cuenta | Póliza jurídica |
| Chile | 2–4× arriendo | Codeudor solidario con RUT + mes de garantía | Boletas de honorarios, carpeta tributaria | Corredoras sin aval ni garantía (Houm) |
| Perú | Sustento de ingresos, a veces "boletas de pago formales emitidas por empresa" | 2 meses de garantía + 1 de adelanto | Recibos por honorarios | Pocas |

Datos de migrantes para el pitch:
- Colombia: el 31,4 % de los venezolanos se sintió discriminado al buscar arriendo (DANE, citado por el BID).
- Lima: ≈ 80 % de los migrantes venezolanos alquila vivienda (ENPOVE 2018).

Matices honestos:
- Al profesional exitoso que migra sí le prestan y arriendan, pagando más el primer año. Fianza Belo vale más cuanto menos colchón tiene la persona.
- Ya existen afianzadoras y pólizas para extranjeros: el valor de Fianza Belo es hacer la prueba más rápida, verificable y privada, y que la garantía siga siendo de la persona.
- Otros productos donde choca la misma persona: cuenta bancaria, tarjeta de crédito, crédito de consumo, celular pospago, carro, hipoteca, visa. El mismo certificado sirve, pero la demo solo muestra el arriendo.

## 4. Lo legal
Consulta a una IA legal colombiana + búsqueda propia. No somos abogados: verificar en la fuente oficial antes de citar en el pitch.

**Colombia (diseñamos para el país más estricto):**
- Ley 820 de 2003, art. 16: prohíbe exigir depósitos en dinero u otras cauciones reales en arriendo de vivienda urbana; serían ineficaces aunque fueran voluntarios. → La reserva es contragarantía a favor de la **afianzadora**, una relación distinta.
- Captación (Código Penal art. 316, EOSF): prometer rendimientos por recibir plata del público sin licencia es riesgo de captación ilegal. → No prometemos rendimientos nuevos; la reserva conserva el rendimiento que Belo ya ofrece.
- Ley 1266 de 2008 (habeas data financiero): si el verificador consulta datos vivos en servidores de Belo, Belo pasa a ser "fuente y operador". → Las métricas viajan dentro del certificado firmado y la persona genera un código por consulta.
- Ley 1581 de 2012 (datos personales): autorización previa, expresa e informada del titular; el verificador acepta términos. Registro ante la SIC solo para empresas grandes.
- Belo no está vigilado por la Superfinanciera en Colombia. → En producción, la reserva la custodia un aliado regulado.
- Una afianzadora no vigilada podría aceptar dólares digitales como contragarantía; una aseguradora vigilada, probablemente no (zona gris).
- Decreto 216 de 2021: el PPT permite a los venezolanos firmar contratos y abrir cuentas.

**Otros países (depósito para vivienda):**
- Argentina: libre desde el DNU 70/2023 (monto y moneda se pactan).
- Brasil: caução en dinero hasta 3 meses, en cuenta de ahorro a favor del inquilino (casi nuestra idea).
- México: depósito de 1–2 meses es lo usual.
- Chile: el "mes de garantía" es lo usual; hay un proyecto de ley ("Arriendo Justo") para regularlo.
- Perú: 2 meses de garantía + 1 de adelanto es lo usual.
- Todos tienen ley de datos personales (Brasil: LGPD). En producción, revisión legal por país con un aliado local.

## 5. Por qué los datos de Belo sirven (pregunta de Juan José Gil)
| Lo que pide el verificador | ¿Belo lo tiene? |
| --- | --- |
| Identidad verificada | Sí (verificación de identidad de Belo) |
| Ingresos de 2–4× canon | Sí (depósitos ACH, SEPA, PayPal, Payoneer, Deel) |
| Estabilidad y antigüedad | Sí (historial mes a mes) |
| De quién viene la plata | Sí (remitente de cada pago) |
| Colchón | Sí (saldo mínimo, ahorro automático) |
| Pagos a tiempo | En parte (solo los que paga desde Belo) |
| Reportes en centrales | No (la afianzadora sigue consultando) |
| Deudas en otros bancos | No |
| Contrato | En parte (lo sube la persona, la IA lo lee, queda "declarado") |
| Garantía | Sí (la reserva) |

Por qué vale: hoy el freelancer muestra extractos en PDF falsificables; los datos de Belo salen de la plataforma y van firmados. Ya existe mercado para este dato: Nova Credit vende evaluación por flujo de caja (Cash Atlas) a prestamistas como HSBC y Scotiabank. Límite: el certificado dice "ingresos recibidos en Belo", no todos sus ingresos, y no reemplaza a Datacrédito. Para un migrante, no tener registro no es tener mal registro.

## 6. Competencia y clientes
- **Clientes, no competencia:** afianzadoras y proptechs que ya quieren aprobar sin fiador. Unifianza y El Libertador (Colombia, ya reciben archivos de extranjeros), Houm (Chile, sin aval ni garantía), QuintoAndar (Brasil, fiança propia en más de 70 ciudades), aseguradoras de caución (Argentina), póliza jurídica (México).
- **Lo más parecido:** Nova Credit (Credit Passport). Traslada historiales de centrales de unos 20 países hacia EE. UU., Canadá y Reino Unido; trabaja con Amex, Verizon, HSBC. Usa historiales de centrales; nosotros, el flujo real de plata en Belo. No vimos a Colombia entre sus países.
- **Otros equipos:** Gemini y ChatGPT, preguntados sin contexto, pusieron un "pasaporte financiero" como su idea número 1, y Belo sugiere "ayudar a alguien sin historial bancario a pedir un crédito". Es probable que otros equipos lleguen a algo parecido. La versión obvia (depósito en dólares al arrendador, o un reporte/dashboard) es ilegal en Colombia o no dice quién la acepta. Por eso nos presentamos como "arrendar sin fiador", no como "pasaporte".

## 7. Decisiones y alternativas descartadas
- **Banca agéntica (Agent Pay):** se llenó; no podemos inscribirnos.
- **Remesas o enviar más barato:** cliché; Belo ya lo hace.
- **Antiestafas por WhatsApp:** descartado; Belo ya tiene alertas y el dolor era débil.
- **Familiar de confianza (adultos mayores pagan facturas):** emotiva, pero cerca de remesas y del reto Banca agéntica; riesgosa de demostrar.
- **Fondo compartido con propósito (viaje, salud):** existe en muchas apps; IA débil; complejidad legal de plata de varios.
- **Enrutador inteligente de pagos:** Belo no lo tiene público, pero se vería poco en la demo y depende de tasas reales.
- **Belo Earn (asistente de cobros para freelancers):** idea que Belo mismo sugirió para Banca agéntica, que ambas IA consideran obvia; la mitad ya existe en Belo.
- **Nombre:** "Passport" → **Fianza Belo**, para no sonar a los demás "pasaportes".
- **IA de la app:** Gemini con créditos de GCP. Respaldo: Meta Model API (USD 132 en créditos).
- **Despliegue:** Vercel. **Datos:** simulados, con la regla del adaptador para conectar Belo después.

## 8. Pitch
- Frase: "La plata de María ya cruza fronteras; su historial no. Fianza Belo convierte lo que ya mueves en Belo en tu fiador."
- Apertura posible: "110 millones de transacciones en Belo, y ninguna le sirve hoy a su dueño para arrendar."
- Respuestas al jurado:
  - "La versión obvia de esta idea, un depósito en dólares al arrendador, es ilegal en Colombia. La nuestra no."
  - "Houm, QuintoAndar y Unifianza ya quieren aprobar a más gente. Les falta un dato confiable de ingresos del exterior. Fianza Belo es ese dato."
  - "No reemplaza a Datacrédito. Pero para un migrante, no tener registro no es tener mal registro."
  - "Lo diseñamos para la ley más estricta, la colombiana. Cada país pasa por revisión legal con un aliado local."
  - "Para conectarlo a Belo de verdad solo hay que cambiar una pieza: el adaptador de datos."
  - "Fianza Belo no resuelve todo el sistema financiero. Resuelve el primer año, el más caro, de quien llega sin historial."
- Siguiente paso para Belo: piloto con una afianzadora en Medellín o Bogotá; base para el crédito que anunciaron.

## 9. Preguntas abiertas
- ¿El jurado prueba la demo en vivo o solo la ve?
- ¿Una afianzadora real aceptaría contragarantía en dólares digitales?
- ¿Hay un dato oficial de cuántos freelancers o remotos cobran del exterior en Colombia?
