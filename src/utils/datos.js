// Ayudas pequeñas para preparar lo que se manda a la API.

/**
 * Quita los campos vacíos y recorta los espacios de los textos. El backend
 * valida los campos que recibe, así que es mejor no mandar cadenas vacías
 * en los campos opcionales.
 */
export function sinVacios(objeto) {
  const limpio = {};
  for (const [clave, valor] of Object.entries(objeto)) {
    if (typeof valor === 'string') {
      const texto = valor.trim();
      if (texto !== '') limpio[clave] = texto;
    } else if (valor !== null && valor !== undefined) {
      limpio[clave] = valor;
    }
  }
  return limpio;
}

/** Busca un elemento por su id dentro de una lista. */
export function porId(lista, id) {
  return lista.find((elemento) => String(elemento.id) === String(id));
}
