# La idea: Fianza Belo

Fianza Belo convierte la plata que una persona ya mueve en Belo en su fiador, para que arriende sin codeudor.

Documento completo (problema por país, legal, competencia, fuentes): https://claude.ai/artifact/H4JSg2bjXBwVMUyJfwKF25

## El problema
En Colombia, Argentina, Brasil, México, Chile y Perú, para arrendar piden ingresos de 2 a 4 veces el canon demostrados con nómina, un fiador con propiedad en la misma ciudad y una consulta a la central de riesgo. Quien cobra del exterior, trabaja por su cuenta o acaba de migrar no tiene ni lo uno ni lo otro.

## El flujo (mover, guardar, usar)
1. **Mover:** la persona recibe sus dólares en Belo (ACH y link de cobro desde EE. UU.).
2. **Certificado:** el código calcula sus métricas y Belo emite un certificado firmado con rangos, sin movimientos.
3. **Compartir:** la persona autoriza, elige qué mostrar y genera un código de un solo uso. Vence a los 7 días y lo puede revocar.
4. **Guardar:** arma una reserva en dólares en su propia cuenta, con compra automática semanal.
5. **Fianza:** la afianzadora abre el certificado, verifica la firma, pregunta a la IA y ve la reserva bloqueada a su favor. Emite la fianza a la inmobiliaria.
6. **Usar:** la persona paga el arriendo desde Belo (Bre-B) y cada pago puntual mejora su nivel.

## Personas del seed (18 meses, semilla fija)
- **María** (estable, nivel alto): venezolana con PPT, diseñadora freelance en Medellín. 3 clientes en EE. UU., uno hace 2 años; ingreso ≈ US$2.000–2.600 al mes por ACH y link de cobro; arriendo $2.000.000 por Bre-B, siempre a tiempo. Belo es su primera cuenta en Colombia.
- **Simón Mejía** (contraste, nivel bajo): freelance en Bogotá con 2 clientes; 18 meses de historial, pero 6 de 36 pagos con fecha límite hechos tarde (30/36). Arriendo $2.000.000. Su meta de reserva es 3 cánones (US$1.500) y solo tiene US$300, así que puede empezarla pero no completarla.

Canales simulados: ACH, link de cobro, conversión USD→COP, Bre-B, belotag, compra automática.

## Qué no construimos
Crédito, alianzas reales, puntaje, conexión real a Belo (no hay MCP ni API para este reto), reglas completas de varios países.

## Reglas legales de diseño (Colombia, el país más estricto)
- Ley 820 de 2003, art. 16: prohíbe depósitos o cauciones reales en arriendo de vivienda. Por eso la reserva es contragarantía a favor de la afianzadora.
- Sin rendimientos nuevos (riesgo de captación).
- Ley 1266 de 2008: el verificador no consulta datos vivos; todo viaja firmado en el certificado.
- Ley 1581 de 2012: autorización expresa antes de compartir.
- En producción, la reserva la custodia un aliado regulado.
