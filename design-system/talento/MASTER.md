# Talento · Sistema de diseño

Fuente de verdad del aspecto de la app. Generado con la skill `ui-ux-pro-max`
y **corregido a mano**: la primera búsqueda devolvió «Marketplace / Directory»
con modo oscuro cinematográfico y tipografía de biblioteca victoriana, porque
la palabra *directory* la mandó a marketplaces. La segunda, con palabras de
negocio, dio la tipografía y los colores que están aquí.

## Qué es Talento

Una herramienta **interna** para que una empresa lleve el registro de su
personal: quién trabaja aquí, cómo contactarlo y dónde encontrarlo en redes.
No es una web de producto ni una landing: nadie tiene que convencerse de nada,
así que no hay héroe, ni llamada a la acción, ni sección de confianza. Lo que
tiene que hacer es **ir rápido y no mentir**: datos al grano, errores claros y
nada que distraiga.

De ahí vienen casi todas las decisiones de abajo.

## Color

Paleta teal profesional con naranja para lo que exige atención. Todas las
combinaciones de abajo están **medidas**, no estimadas; el número es la
relación de contraste y el mínimo del proyecto es 4.5:1 para texto y 3:1 para
bordes de control (WCAG 1.4.11).

| Token | Hex | Para qué | Contraste |
|---|---|---|---|
| `principal` | `#0F766E` | Botones, pestaña activa, enlaces | 5.47:1 con blanco |
| `principalClaro` | `#E3F2EF` | Fichas, fondo de la opción elegida | 4.75:1 con `principal` encima |
| `acento` | `#C2410C` | Lo que pide atención sin ser un error | 5.18:1 sobre tarjeta |
| `peligro` | `#B3261E` | Eliminar, errores | 6.54:1 en los dos sentidos |
| `fondo` | `#F2F7F6` | Fondo de pantalla | — |
| `superficie` | `#FFFFFF` | Tarjetas y campos | — |
| `borde` | `#D3E2DF` | Separadores finos | decorativo |
| `bordeControl` | `#74908C` | Borde de campos y controles | 3.44:1 sobre blanco |
| `texto` | `#0F2E2A` | Texto principal | 14.54:1 sobre tarjeta |
| `textoSuave` | `#4F6360` | Texto secundario | 6.39:1 sobre tarjeta |

**Por qué teal y no el azul marino anterior:** el azul marino es el color por
defecto de cualquier app corporativa; el teal mantiene la seriedad y hace que
se reconozca. El naranja no es decorativo: marca lo que cambió o lo que falta.

**Prohibido:** el teal claro (`#0D9488`) detrás de texto blanco. Da 3.74:1 y
no pasa. Para texto blanco, siempre `principal`.

## Tipografía

- **Títulos:** Poppins (600/700). Geométrica, moderna, profesional.
- **Cuerpo:** la del sistema. Legible en cualquier teléfono y sin coste de carga.
- **Números grandes** (los del resumen): Poppins 700.

Base 16px, interlineado 1.5, nada de texto por debajo de 12px.

Sólo se carga una familia, y sólo para títulos: en una herramienta que se abre
veinte veces al día, un segundo de fuentes cargando es peor que un título con
menos personalidad.

## Movimiento

Discreto (3/10). Nada de animaciones decorativas. Sólo:

- Pulsación: `opacity 0.85` inmediata, que es lo que ya hace `Boton`.
- Carga: el indicador dentro del propio botón, no una pantalla completa.
- Respetar `prefers-reduced-motion`.

## Estructura

Pestañas abajo, **cinco como máximo** (regla de navegación: más de cinco se
vuelve un menú). Quedaron así, y el orden es el de uso real:

| Pestaña | Qué es |
|---|---|
| Equipo | El resumen del personal arriba y la lista debajo |
| Teléfonos | Los números de contacto |
| Redes | Las redes sociales que la empresa registra |
| Perfiles | Qué perfil tiene cada empleado en cada red |
| Informe | El PDF con todo el personal activo |

**La pantalla de Equipo abre con el estado del equipo**, no con una lista
cruda: cuántos empleados activos hay, en cuántas ciudades y quién entró
último. Un número grande responde antes que diez filas.

## Lenguaje

La regla: **la app no habla como la base de datos**.

| Nunca | Siempre |
|---|---|
| Persona, usuario, registro | Empleado, miembro del equipo |
| Perfil social | Perfil en una red |
| Eliminar (persona) | Dar de baja |
| «No hay datos» | «Todavía no hay nadie en el equipo» |
| «Error 400» | El campo que falla y qué se espera de él |

Los estados vacíos dicen qué hacer, no que no hay nada.

## Accesibilidad (no negociable)

- Contraste ≥ 4.5:1 en texto, ≥ 3:1 en bordes de control. Medido, no estimado.
- Zonas táctiles ≥ 44×44 px; `hitSlop` en los iconos pequeños.
- Nada que dependa de pasar el ratón por encima: en un teléfono no existe.
- Iconos SVG, **nunca emojis** como iconos.
- Todo control sin texto visible lleva `accessibilityLabel`.
- El color nunca es la única señal: siempre acompañado de texto o forma.

## Anti-patrones que aquí se notan

- **Interfaz recargada.** Es la queja número uno de las herramientas internas.
  Si una pantalla necesita una leyenda, está mal.
- **Sin presencia.** El extremo contrario: tan neutra que no se distingue de un
  formulario de prueba. Es justo de donde viene esta app, y el motivo del
  rediseño.
