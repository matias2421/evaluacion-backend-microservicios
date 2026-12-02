// Perfiles sociales: /api/perfiles-sociales en el servicio de gestión.
//
// La clave de un perfil son dos campos juntos (red social + persona), así que
// actualizar y eliminar llevan los dos en la dirección. Una persona no puede
// tener dos perfiles en la misma red: eso responde 409.

import { apiGestion } from './cliente';

export async function listarPerfiles() {
  const { data } = await apiGestion.get('/api/perfiles-sociales');
  return data;
}

export async function perfilesDePersona(usuarioId) {
  const { data } = await apiGestion.get(`/api/perfiles-sociales/usuario/${usuarioId}`);
  return data;
}

export async function crearPerfil(perfil) {
  const { data } = await apiGestion.post('/api/perfiles-sociales', perfil);
  return data;
}

export async function actualizarPerfil(redSocialId, usuarioId, cambios) {
  const { data } = await apiGestion.put(
    `/api/perfiles-sociales/${redSocialId}/${usuarioId}`,
    cambios
  );
  return data;
}

export async function eliminarPerfil(redSocialId, usuarioId) {
  await apiGestion.delete(`/api/perfiles-sociales/${redSocialId}/${usuarioId}`);
}
