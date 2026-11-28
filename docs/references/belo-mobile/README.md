# Referencias visuales · app móvil

Estas capturas sirven para construir `/maria` con una apariencia y navegación familiares para quien usa la app de Belo. **No son pantallas del prototipo ni datos de prueba.** La interfaz final debe usar los datos simulados de María, textos en español de Colombia y el flujo de `docs/demo-script.md`. No incluir logos ni copiar el nombre, foto, identificador, saldo u otros datos de la cuenta que aparece en las capturas.

## Capturas y qué tomar de cada una

| Archivo | Patrón visual a reproducir | Aplicación en Fianza Belo |
| --- | --- | --- |
| [`homepage1.jpeg`](homepage1.jpeg) | Inicio oscuro; encabezado compacto; tarjeta principal de saldo; acento verde; tarjetas secundarias; accesos rápidos en cuadrícula; barra de navegación fija abajo con acción central destacada. | Base de `/maria`. La tarjeta principal puede mostrar **Mi nivel** y un resumen de ingresos verificados; accesos rápidos a **Compartir**, **Reserva** y **Pagar arriendo**. |
| [`homepage2.jpeg`](homepage2.jpeg) | Continuación del inicio: secciones con título y enlace «Ver más», tarjetas horizontales y módulos de descubrimiento. | Mantener ritmo, márgenes y jerarquía al presentar métricas, explicación del nivel y acciones secundarias. No reproducir cotizaciones ni promociones ajenas al flujo. |
| [`more-shortcuts.jpeg`](more-shortcuts.jpeg) | Panel inferior de accesos rápidos sobre la pantalla atenuada: superficie gris oscuro, tirador, título y cuadrícula de iconos con etiquetas. | Referencia para un menú de acciones de María si mejora la navegación. Mostrar únicamente funciones implementadas de la demo. |
| [`more-shorecuts2.jpeg`](more-shorecuts2.jpeg) | Continuación desplazable del mismo panel; agrupación por categorías y separación generosa. | Referencia para estados con más opciones, sin añadir funciones de Belo fuera de alcance. El nombre del archivo se conserva tal como fue recibido. |
| [`profile-settings.jpeg`](profile-settings.jpeg) | Pantalla interna con flecha de regreso, título centrado, tarjeta destacada y lista de filas agrupadas con icono y chevrón. | Referencia para las pantallas de **Compartir** y **Reserva**: encabezado simple, secciones agrupadas y acciones claras. No copiar datos personales visibles. |

## Guía de implementación

1. Diseñar primero a **390 px de ancho** y adaptar después a otros tamaños. Conservar fondo casi negro, tarjetas gris carbón, bordes sutiles, esquinas redondeadas y verde brillante para acciones principales y estados positivos.
2. Reproducir la **estructura visual** de las capturas: márgenes laterales amplios, títulos blancos, texto secundario gris, tarjetas separadas y accesos con icono encima de su etiqueta. Crear componentes reutilizables para tarjeta, encabezado, acceso, fila y navegación inferior.
3. Ubicar el flujo de la demo dentro de esa estructura: **Mi nivel → Compartir → Reserva → Pagar arriendo**. Los estados de consentimiento, código, reserva bloqueada y confirmación deben sentirse parte de la misma app.
4. Usar iconos propios o de una biblioteca con licencia compatible; no incrustar ni recortar elementos gráficos de estas capturas. Evitar logos. El pie debe decir: «Concepto para Belo · Hackathon 30X · datos simulados».
5. Tomar los números y estados de la API. No mostrar saldos o rendimientos de las capturas ni prometer rendimientos nuevos. Para la reserva, usar el lenguaje y las restricciones de `AGENTS.md` y `.claude/rules/ui.md`.
6. Mantener contraste AA, botones de al menos 44 px, etiquetas accesibles y confirmación explícita antes de toda operación simulada con plata. La barra inferior no debe tapar contenido ni controles.

## Criterio de revisión visual

A 390 px, comparar la pantalla inicial y una pantalla interna del prototipo con `homepage1.jpeg` y `profile-settings.jpeg`: deben coincidir en composición, densidad, contraste, forma de tarjetas y jerarquía de acciones. La información y los controles deben corresponder al guion del prototipo, no a las funciones comerciales de las capturas.
