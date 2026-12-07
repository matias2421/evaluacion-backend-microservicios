// Configuración de Expo.
//
// Lo fijo vive en app.json; aquí solo va lo que depende de dónde se publique.
//
// GitHub Pages sirve el sitio bajo /<nombre-del-repositorio>, así que la
// exportación para ese destino necesita saberlo o los archivos se buscarían
// en la raíz del dominio. Pero esa ruta base no debe aplicarse al desarrollo
// local ni a las compilaciones del teléfono, donde la app vive en la raíz.
//
// De ahí que sea una variable y no un valor fijo: `npm run build:web` la
// define; `npm run web` no.

const app = require('./app.json');

module.exports = () => {
  const rutaBase = process.env.EXPO_BASE_URL;

  return {
    ...app.expo,
    ...(rutaBase
      ? { experiments: { ...(app.expo.experiments ?? {}), baseUrl: rutaBase } }
      : {}),
  };
};
