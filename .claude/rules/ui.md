---
paths:
  - "app/[[]persona]/**"
  - "app/afianzadora/**"
  - "components/**"
---

# Reglas de interfaz

- Lenguaje simple. Nunca mostrar "cripto", "USDT", "USDC", "stablecoin", "JWS", "token" ni "firma digital". Decir "dólares", "reserva", "verificado por Belo".
- `/maria` y `/simon` son móvil primero (diseña a 390 px de ancho). `/afianzadora` es escritorio primero.
- Toda acción con plata muestra un resumen y un botón de confirmación explícito antes de ejecutarse.
- Pie en ambas apps: "Concepto para Belo · Hackathon 30X · datos simulados". No usar el logo de Belo; el nombre va en texto.
- Los números que se muestran vienen de la API, nunca se calculan en el componente.
- Cada pantalla del guion (`docs/demo-script.md`) tiene `data-testid` en sus botones principales para Playwright.
- Accesible: contraste AA, botones de al menos 44 px de alto, etiquetas en los campos.
