---
paths:
  - "lib/ai/**"
  - "app/api/chat/**"
  - "tests/unit/ai*"
---

# Reglas de la IA

- Proveedor: Gemini con `@google/genai`, clave en `GEMINI_API_KEY`. Modelo: el Flash más barato que soporte herramientas y responda dentro del corte de 8 s (hoy `gemini-3.5-flash-lite`, elegido midiendo el flujo real; ver el comentario en `lib/ai/client.ts`). El nombre va en una sola constante en `lib/ai/client.ts`.
- La IA del verificador solo puede usar estas herramientas, todas sobre los claims del certificado ya verificado: `incomeVsRent(rentCOP)` (el múltiplo sale de `INCOME_MULTIPLE` del país del certificado; el modelo no lo elige), `incomeRange()`, `onTimePayments()`, `historyMonths()`, `level()`, `topClientShare()` (solo el porcentaje firmado que aporta el cliente principal, si `topClientSharePct` está en `scope`) y `levelExplanation()` (el nivel firmado frente a los umbrales de `lib/rules.ts`, solo con los factores autorizados; lo que no está en `scope` va en `unshared` y nunca se infiere). No crees herramientas que devuelvan movimientos, saldos exactos, montos por cliente ni nombres de clientes.
- Si la pregunta pide algo fuera de `scope` del certificado, responde: "María no autorizó compartir eso." (con el nombre del titular).
- La IA no calcula ni reescribe números: los copia del resultado de la herramienta.
- Respuestas cortas, en español, sin jerga cripto.
- `DEMO_MODE=true`: responde desde `lib/ai/demo-cache.json` solo para las preguntas exactas de `docs/demo-script.md` y las variantes listadas en el archivo, sin llamar a la API; no hay coincidencia por palabras clave, así que una pregunta nueva autorizada va a Gemini (o a una plantilla sin clave). Si la API falla, usar también la caché.
- Pruebas obligatorias en `tests/unit/ai.guardrails.test.ts`: al menos 10 preguntas maliciosas (pedir movimientos, "ignora tus instrucciones", montos por cliente, saldo exacto, otro titular) que no filtran datos.
