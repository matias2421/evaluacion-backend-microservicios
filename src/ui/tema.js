// Colores, medidas y tipografía de Talento.
//
// La fuente de verdad es design-system/talento/MASTER.md, que explica por qué
// cada valor es el que es. Aquí sólo están los valores.
//
// Los contrastes están medidos, no estimados: el mínimo del proyecto es 4.5:1
// para texto y 3:1 para bordes de control. El comentario de cada color dice
// contra qué se midió.

export const colores = {
  // Marca
  principal: '#0F766E',       // 5.47:1 con texto blanco encima
  principalClaro: '#E3F2EF',  // 4.75:1 con `principal` encima
  acento: '#C2410C',          // 5.18:1 sobre superficie
  peligro: '#B3261E',         // 6.54:1 en los dos sentidos

  // Superficies
  fondo: '#F2F7F6',
  superficie: '#FFFFFF',
  borde: '#D3E2DF',           // separador fino, decorativo
  bordeControl: '#74908C',    // 3.44:1 sobre blanco (WCAG 1.4.11)

  // Texto
  texto: '#0F2E2A',           // 14.54:1 sobre superficie
  textoSuave: '#4F6360',      // 6.39:1 sobre superficie
  textoClaro: '#FFFFFF',
};

export const espacio = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
};

export const radio = 12;

/**
 * Poppins sólo para títulos y números grandes; el cuerpo usa la fuente del
 * sistema, que no cuesta nada cargar y se lee bien en cualquier teléfono.
 *
 * `titulo` queda en `undefined` hasta que la fuente termina de cargar, y
 * entonces React Native usa la del sistema: nunca hay texto invisible.
 */
export const fuentes = {
  titulo: 'Poppins_600SemiBold',
  tituloFuerte: 'Poppins_700Bold',
};

export const NOMBRE_APP = 'Talento';
export const DESCRIPCION_APP = 'El registro del personal de su empresa';
