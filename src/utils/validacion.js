'use strict';

const { ErrorValidacion } = require('./errores');

/**
 * Reglas de validación que usan los setters de los modelos. Cada regla
 * devuelve el valor normalizado o lanza ErrorValidacion con el campo.
 */

const MAX_ENTERO = 2147483647;
const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' });

/** Fecha de hoy en Colombia, 'AAAA-MM-DD' */
function hoyColombia() {
  return formatoDia.format(new Date());
}

function fallo(campo, mensaje) {
  return new ErrorValidacion([{ campo, mensaje }]);
}

function vacio(valor) {
  return valor === undefined || valor === null ||
    (typeof valor === 'string' && valor.trim() === '');
}

const reglas = {
  texto(campo, valor, { obligatorio = true, max }) {
    if (vacio(valor)) {
      if (obligatorio) throw fallo(campo, 'Es obligatorio');
      return null;
    }
    if (typeof valor !== 'string') throw fallo(campo, 'Debe ser un texto');
    const limpio = valor.trim().replace(/\s+/g, ' ');
    if (limpio.length > max) throw fallo(campo, `No puede superar ${max} caracteres`);
    return limpio;
  },

  enteroPositivo(campo, valor) {
    const texto = typeof valor === 'number' || typeof valor === 'string'
      ? String(valor).trim()
      : '';
    const n = Number(texto);
    if (!/^\d+$/.test(texto) || n <= 0 || n > MAX_ENTERO) {
      throw fallo(campo, 'Debe ser un número entero positivo');
    }
    return n;
  },

  /** Fecha real 'AAAA-MM-DD', desde 1900 y no futura */
  fecha(campo, valor) {
    const texto = typeof valor === 'string' ? valor.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
      throw fallo(campo, 'Debe tener el formato AAAA-MM-DD');
    }
    const [a, m, d] = texto.split('-').map(Number);
    const f = new Date(Date.UTC(a, m - 1, d));
    if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) {
      throw fallo(campo, 'No es una fecha real');
    }
    if (a < 1900) throw fallo(campo, 'No puede ser anterior a 1900');
    if (texto > hoyColombia()) throw fallo(campo, 'No puede ser una fecha futura');
    return texto;
  },

  url(campo, valor, { max }) {
    const texto = reglas.texto(campo, valor, { max });
    if (!/^https?:\/\/\S+$/i.test(texto)) {
      throw fallo(campo, 'Debe empezar por http:// o https://');
    }
    try {
      new URL(texto);
    } catch {
      throw fallo(campo, 'No es una dirección web válida');
    }
    return texto;
  },

  telefono(campo, valor) {
    const texto = typeof valor === 'string' || typeof valor === 'number'
      ? String(valor).trim()
      : '';
    if (!/^\+?\d{7,15}$/.test(texto)) {
      throw fallo(campo, 'Debe tener entre 7 y 15 dígitos (admite + inicial)');
    }
    return texto;
  },

  /** Una opción de la lista; acepta mayúsculas/minúsculas y la normaliza */
  opcion(campo, valor, opciones) {
    const texto = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
    const encontrada = opciones.find((o) => o.toLowerCase() === texto);
    if (!encontrada) throw fallo(campo, `Debe ser uno de: ${opciones.join(', ')}`);
    return encontrada;
  },

  booleano(campo, valor) {
    if ([true, 1, '1', 'true'].includes(valor)) return true;
    if ([false, 0, '0', 'false'].includes(valor)) return false;
    throw fallo(campo, 'Debe ser true o false');
  },
};

/**
 * Asigna varios campos por sus setters y junta TODOS los errores en un
 * solo ErrorValidacion (400), en lugar de detenerse en el primero.
 */
function asignarCampos(instancia, datos, campos) {
  const detalles = [];
  for (const campo of campos) {
    try {
      instancia[campo] = datos[campo];
    } catch (err) {
      if (!(err instanceof ErrorValidacion)) throw err;
      detalles.push(...err.detalles);
    }
  }
  if (detalles.length > 0) throw new ErrorValidacion(detalles);
}

/** Solo los campos permitidos que vinieron en el cuerpo (para actualizar) */
function soloCampos(cuerpo, campos) {
  const datos = {};
  if (cuerpo && typeof cuerpo === 'object') {
    for (const campo of campos) {
      if (Object.prototype.hasOwnProperty.call(cuerpo, campo)) datos[campo] = cuerpo[campo];
    }
  }
  return datos;
}

function validarId(valor, campo = 'id') {
  return reglas.enteroPositivo(campo, valor);
}

module.exports = { reglas, asignarCampos, soloCampos, validarId, hoyColombia };
