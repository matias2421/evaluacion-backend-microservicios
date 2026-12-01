'use strict';

const PDFDocument = require('pdfkit');

/**
 * Dibuja el reporte de personal con pdfkit (paquete de npm).
 * - Cada persona: nombre, nacimiento, edad, ciudad, teléfonos y perfiles.
 * - Tablas que miden el alto real de cada fila (las direcciones largas se
 *   parten en varias líneas) y pasan de página sin cortar ni superponer.
 * - "Página X de Y" en todas las páginas (bufferPages).
 */

const COLOR = {
  titulo: '#1f3a5f',
  texto: '#1f2328',
  tenue: '#57606a',
  linea: '#c9ced6',
  cabecera: '#e9eef5',
};
const MARGEN = { top: 50, bottom: 60, left: 50, right: 50 };
const PAD_X = 6;
const PAD_Y = 4;

// Las fuentes estándar de PDF usan WinAnsi: tildes, ñ, ü, ¿ y ¡ sí; otros
// caracteres se reemplazan para no dibujar símbolos rotos.
const EXTRA_WINANSI = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
function textoSeguro(valor) {
  return String(valor ?? '')
    .normalize('NFC')
    .replace(/[    ]/g, ' ')
    // Bandera u: un emoji (dos unidades UTF-16) se cambia por un solo "?"
    .replace(/[^\n\x20-\x7E\xA1-\xFF]/gu, (c) => (EXTRA_WINANSI.includes(c) ? c : '?'));
}

function fechaCorta(iso) {
  const [a, m, d] = String(iso).split('-');
  return a && m && d ? `${d}/${m}/${a}` : textoSeguro(iso);
}

class LienzoReporte {
  constructor(doc) {
    this.doc = doc;
    this.x = MARGEN.left;
  }

  get ancho() {
    return this.doc.page.width - MARGEN.left - MARGEN.right;
  }

  get limite() {
    return this.doc.page.height - MARGEN.bottom;
  }

  /** Página nueva si no caben `alto` puntos. Devuelve true si la creó. */
  asegurarEspacio(alto) {
    if (this.doc.y + alto <= this.limite) return false;
    this.doc.addPage();
    return true;
  }

  fuente(nombre, tamano, color = COLOR.texto) {
    this.doc.font(nombre).fontSize(tamano).fillColor(color);
    return this.doc;
  }

  linea(grosor = 0.75, color = COLOR.linea) {
    const y = this.doc.y;
    this.doc.save().moveTo(this.x, y).lineTo(this.x + this.ancho, y)
      .lineWidth(grosor).strokeColor(color).stroke().restore();
  }

  encabezado({ total, correo, fechaHora }) {
    this.fuente('Helvetica-Bold', 20, COLOR.titulo)
      .text('Reporte de personal', this.x, this.doc.y, { width: this.ancho });
    this.doc.moveDown(0.3);
    this.fuente('Helvetica', 10, COLOR.tenue);
    this.doc.text(`Generado: ${textoSeguro(fechaHora)} (hora de Colombia)`, { width: this.ancho });
    this.doc.text(`Solicitado por: ${textoSeguro(correo)}`, { width: this.ancho });
    this.fuente('Helvetica-Bold', 10, COLOR.texto)
      .text(`Total de personas activas: ${total}`, { width: this.ancho });
    this.doc.moveDown(0.6);
    this.linea(1.2, COLOR.titulo);
    this.doc.moveDown(1);
  }

  sinPersonas() {
    this.fuente('Helvetica-Oblique', 12, COLOR.tenue)
      .text('No hay personas activas registradas.', this.x, this.doc.y, {
        width: this.ancho,
        align: 'center',
      });
  }

  // ------------------------------------------------------------------ tablas
  altoFila(celdas, columnas, fuente) {
    this.fuente(fuente, 9.5);
    const altos = celdas.map((texto, i) =>
      this.doc.heightOfString(texto, { width: columnas[i].ancho - PAD_X * 2 }));
    return Math.max(...altos) + PAD_Y * 2;
  }

  fila(celdas, columnas, { cabecera = false } = {}) {
    const fuente = cabecera ? 'Helvetica-Bold' : 'Helvetica';
    const alto = this.altoFila(celdas, columnas, fuente);
    const y = this.doc.y;

    if (cabecera) {
      this.doc.save().rect(this.x, y, this.ancho, alto).fill(COLOR.cabecera).restore();
    }
    let x = this.x;
    celdas.forEach((texto, i) => {
      this.fuente(fuente, 9.5, cabecera ? COLOR.titulo : COLOR.texto)
        .text(texto, x + PAD_X, y + PAD_Y, { width: columnas[i].ancho - PAD_X * 2 });
      x += columnas[i].ancho;
    });
    this.doc.y = y + alto;
    this.linea(0.5);
    this.doc.x = this.x;
  }

  /** Tabla con cabecera; si pasa de página, repite la cabecera */
  tabla(titulo, columnas, filas) {
    const cab = columnas.map((c) => c.titulo);
    const altoTitulo = 18;
    const altoCab = this.altoFila(cab, columnas, 'Helvetica-Bold');

    if (filas.length === 0) {
      this.asegurarEspacio(altoTitulo + 16);
      this.subtitulo(titulo);
      this.fuente('Helvetica-Oblique', 9.5, COLOR.tenue)
        .text('Sin registros', this.x + PAD_X, this.doc.y, { width: this.ancho });
      this.doc.moveDown(0.4);
      return;
    }

    // Título + cabecera + primera fila siempre juntos
    this.asegurarEspacio(altoTitulo + altoCab + this.altoFila(filas[0], columnas, 'Helvetica'));
    this.subtitulo(titulo);
    this.fila(cab, columnas, { cabecera: true });

    for (const celdas of filas) {
      if (this.asegurarEspacio(this.altoFila(celdas, columnas, 'Helvetica'))) {
        this.subtitulo(`${titulo} (continuación)`);
        this.fila(cab, columnas, { cabecera: true });
      }
      this.fila(celdas, columnas);
    }
    this.doc.moveDown(0.4);
  }

  subtitulo(texto) {
    this.fuente('Helvetica-Bold', 10.5, COLOR.titulo)
      .text(texto, this.x, this.doc.y, { width: this.ancho });
    this.doc.moveDown(0.2);
  }

  // ----------------------------------------------------------------- persona
  persona(p, numero) {
    const nombre = `${numero}. ${textoSeguro(p.nombreCompleto)}`;
    const datos = `Nacimiento: ${fechaCorta(p.fechaNacimiento)}   ·   ` +
      `Edad: ${p.edad} años   ·   Ciudad: ${textoSeguro(p.ciudadDomicilio)}`;

    this.fuente('Helvetica-Bold', 13, COLOR.titulo);
    const altoNombre = this.doc.heightOfString(nombre, { width: this.ancho });
    this.fuente('Helvetica', 10);
    const altoDatos = this.doc.heightOfString(datos, { width: this.ancho });
    // Nombre, datos y el inicio de la primera tabla en la misma página
    this.asegurarEspacio(altoNombre + altoDatos + 60);

    this.fuente('Helvetica-Bold', 13, COLOR.titulo).text(nombre, this.x, this.doc.y, { width: this.ancho });
    this.doc.moveDown(0.15);
    this.fuente('Helvetica', 10, COLOR.texto).text(datos, { width: this.ancho });
    this.doc.moveDown(0.5);

    const telefonos = p.telefonos.map((t) => [
      textoSeguro(t.numeroTelefono),
      textoSeguro(t.tipoTelefono),
      t.activo ? 'Activo' : 'Inactivo',
    ]);
    this.tabla('Teléfonos', [
      { titulo: 'Número', ancho: this.ancho * 0.4 },
      { titulo: 'Tipo', ancho: this.ancho * 0.3 },
      { titulo: 'Estado', ancho: this.ancho * 0.3 },
    ], telefonos);

    const perfiles = p.perfilesSociales.map((ps) => [
      textoSeguro(ps.redSocial?.nombre ?? `Red ${ps.redSocialId}`),
      textoSeguro(ps.urlPerfil),
    ]);
    this.tabla('Perfiles sociales', [
      { titulo: 'Red social', ancho: this.ancho * 0.28 },
      { titulo: 'Dirección del perfil', ancho: this.ancho * 0.72 },
    ], perfiles);

    this.doc.moveDown(0.6);
    this.linea();
    this.doc.moveDown(0.9);
  }

  /** "Página X de Y" en cada página, dentro del margen inferior */
  piesDePagina(fechaHora) {
    const { start, count } = this.doc.bufferedPageRange();
    for (let i = start; i < start + count; i += 1) {
      this.doc.switchToPage(i);
      const margenOriginal = this.doc.page.margins.bottom;
      this.doc.page.margins.bottom = 0; // escribir en el margen sin crear página
      const y = this.doc.page.height - 38;
      this.fuente('Helvetica', 8, COLOR.tenue);
      this.doc.text(`Reporte de personal · ${textoSeguro(fechaHora)}`, this.x, y, {
        width: this.ancho / 2, lineBreak: false,
      });
      this.doc.text(`Página ${i - start + 1} de ${count}`, this.x + this.ancho / 2, y, {
        width: this.ancho / 2, align: 'right', lineBreak: false,
      });
      this.doc.page.margins.bottom = margenOriginal;
    }
  }
}

/** Devuelve el PDF completo como Buffer (nunca uno a medias) */
function dibujarReportePersonas({ personas, correoSolicitante, fechaHora, generadoEn }) {
  return new Promise((resolver, rechazar) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: MARGEN,
      bufferPages: true,
      info: {
        Title: 'Reporte de personal',
        Author: 'srv-reportes',
        CreationDate: generadoEn,
      },
    });
    const partes = [];
    doc.on('data', (parte) => partes.push(parte));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rechazar);

    try {
      const lienzo = new LienzoReporte(doc);
      lienzo.encabezado({ total: personas.length, correo: correoSolicitante, fechaHora });
      if (personas.length === 0) {
        lienzo.sinPersonas();
      } else {
        personas.forEach((p, i) => lienzo.persona(p, i + 1));
      }
      lienzo.piesDePagina(fechaHora);
      doc.end();
    } catch (err) {
      rechazar(err);
    }
  });
}

module.exports = { dibujarReportePersonas, textoSeguro };
