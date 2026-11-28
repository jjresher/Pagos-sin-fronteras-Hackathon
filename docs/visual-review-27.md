# Revisión visual de Huella · issue #27

Comparación a **390 × 844 px**. Cada par muestra a la izquierda la referencia escalada a 390 px y a la derecha el prototipo. Los nombres, la foto y el belotag reales de las referencias están tapados en los pares; los archivos originales siguen sujetos a la limpieza indicada en el issue #26 antes de publicar el repositorio. Las capturas del prototipo usan solo datos simulados.

## Evidencia por referencia y pantalla

| Referencia | Pantalla del prototipo | Par antes | Par después | Hallazgos por zona |
| --- | --- | --- | --- | --- |
| `homepage1.jpeg` | [Inicio](screenshots/issue-27/despues/inicio.jpeg) | [Antes](screenshots/issue-27/antes/par-inicio.jpeg) | [Después](screenshots/issue-27/despues/par-inicio.jpeg) | **Estructura:** encabezado, saldo, tarjeta destacada, carrusel, accesos y barra inferior en el mismo orden. **Espaciado:** la tarjeta Huella era demasiado alta y empujaba los accesos; se compactaron saldo, tarjeta y separaciones. **Tipografía:** se redujo el título de Huella para que respire como la tarjeta de referencia. **Color:** superficies más neutras y verde de acción más vivo. **Iconos:** se conservan de Lucide y representan funciones de la demo. **Barra:** se aumentó a 96 px y comienza cerca del mismo punto. **Scroll:** los accesos ya aparecen antes de la barra a 844 px. |
| `homepage2.jpeg` | [Inicio desplazado](screenshots/issue-27/despues/inicio-desplazado.jpeg) | [Antes](screenshots/issue-27/antes/par-inicio-desplazado.jpeg) | [Después](screenshots/issue-27/despues/par-inicio-desplazado.jpeg) | **Estructura y scroll:** después de los accesos se muestran los pasos reales de Huella, en vez de cotizaciones, promociones o canales ajenos a la demo. **Espaciado y color:** tarjetas carbón con intervalos constantes y acciones en verde. **Barra:** permanece fija; el contenido tiene espacio inferior para no quedar tapado. |
| `profile-settings.jpeg` | [Mi Huella](screenshots/issue-27/despues/mi-huella.jpeg) | [Antes](screenshots/issue-27/antes/par-mi-huella.jpeg) | [Después](screenshots/issue-27/despues/par-mi-huella.jpeg) | **Estructura:** la tarjeta larga se dividió en identidad simulada, tarjeta destacada y lista agrupada, como la referencia. **Espaciado:** la lista inicia cerca de la misma altura. **Tipografía:** título centrado y filas compactas. **Iconos y color:** icono circular, chevrón y verde de navegación. La cuarta fila es necesaria para Pagar arriendo. |
| `profile-settings.jpeg` | [Mi nivel](screenshots/issue-27/despues/mi-nivel.jpeg) | — | [Par](screenshots/issue-27/despues/par-mi-nivel.jpeg) | Encabezado centrado, tarjetas agrupadas y cifras del servidor. El contenido de métricas reemplaza los ajustes de perfil. |
| `profile-settings.jpeg` | [Compartir](screenshots/issue-27/despues/compartir.jpeg) | — | [Par](screenshots/issue-27/despues/par-compartir.jpeg) | Encabezado, tarjeta destacada y selección agrupada; los controles de autorización mantienen al menos 44 px. |
| `profile-settings.jpeg` | [Reserva](screenshots/issue-27/despues/reserva.jpeg) | — | [Par](screenshots/issue-27/despues/par-reserva.jpeg) | Tarjeta de estado y filas de importes; la acción exige confirmación antes de modificar la reserva. |
| `profile-settings.jpeg` | [Pagar arriendo](screenshots/issue-27/despues/pagar-arriendo.jpeg) | — | [Par](screenshots/issue-27/despues/par-pagar-arriendo.jpeg) | Tarjeta de cuota y filas de detalle; el pago exige confirmación. |

[Inicio a 1280 px](screenshots/issue-27/despues/inicio-escritorio.jpeg) · [Afianzadora a 1280 px](screenshots/issue-27/despues/afianzadora-escritorio.jpeg)

## Diferencias resueltas y excepciones

- **Resuelto:** la tarjeta Huella, el saldo y los espacios verticales dejaban los accesos rápidos casi ocultos en el primer alto de pantalla. Ahora los accesos se ven por encima de la barra inferior.
- **Resuelto:** el centro de Mi Huella era una sola tarjeta extensa; ahora sigue el ritmo de tarjeta de identidad, tarjeta destacada y lista de la referencia.
- **Resuelto:** las superficies tenían un tinte verde fuerte y la acción principal era verde pálido. El contraste de carbón y menta se aproxima más a las capturas.
- **Excepción intencional:** Huella ocupa la tarjeta principal y el primer acceso. Los datos, iniciales y textos de la demo reemplazan cualquier dato o promoción de la cuenta fotografiada.
- **Excepción intencional:** no se reproduce la barra de estado del sistema operativo, el logo ni el wordmark; son capturas del prototipo en navegador. Las cotizaciones y promociones de `homepage2.jpeg` se sustituyen por acciones reales de Huella.
- **Pendiente de revisión humana:** comprobar la semejanza en la vista previa del PR. El panel opcional de accesos de #26 no existe, por eso no se compararon `more-shortcuts.jpeg` ni `more-shorecuts2.jpeg`.

El recorrido de Playwright comprueba 390 px sin desbordamiento horizontal, barra inferior fija, controles simulados deshabilitados, navegación de las cuatro vistas y marco centrado a 1280 px. Las pruebas existentes comprueban la confirmación de reserva y pago. `/afianzadora` no se modificó y conserva su diseño claro de escritorio.
