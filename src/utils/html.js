'use strict';

/**
 * Páginas HTML mínimas para lo que se abre en el navegador: el enlace de
 * verificación del correo y la página de prueba de OAuth. Todo valor que
 * venga de la URL pasa por escaparHtml() antes de mostrarse.
 */

function escaparHtml(valor) {
  return String(valor).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

const ESTILOS = `
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 16px/1.55 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
         background: #f4f3ef; color: #1f2328; }
  main { max-width: 40rem; margin: 3rem auto; padding: 2rem; background: #fff;
         border: 1px solid #d8d6cf; border-radius: 12px; }
  h1 { margin: 0 0 .75rem; font-size: 1.5rem; line-height: 1.25; }
  p { margin: .5rem 0; }
  .ok { color: #1a5e2a; } .error { color: #a1221b; }
  code, pre { font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: .9rem; }
  pre { background: #f6f8fa; border: 1px solid #d8d6cf; border-radius: 8px; padding: .75rem;
        white-space: pre-wrap; word-break: break-all; }
  button { min-height: 44px; padding: .6rem 1.1rem; font: inherit; font-weight: 600;
           color: #fff; background: #1f4e79; border: 0; border-radius: 8px; cursor: pointer; }
  button:hover { background: #173b5c; }
  button:focus-visible { outline: 3px solid #e3a008; outline-offset: 2px; }
  .nota { color: #57606a; font-size: .9rem; }
`;

function paginaHtml({ titulo, contenido, script = '' }) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escaparHtml(titulo)}</title>
<style>${ESTILOS}</style>
</head>
<body>
<main>${contenido}</main>
${script}
</body>
</html>`;
}

module.exports = { escaparHtml, paginaHtml };
