// Redes sociales: /api/redes-sociales en el servicio de gestión.
// Eliminar una red que tenga perfiles asociados responde 409.

import { apiGestion } from './cliente';

export async function listarRedes() {
  const { data } = await apiGestion.get('/api/redes-sociales');
  return data;
}

export async function crearRed(red) {
  const { data } = await apiGestion.post('/api/redes-sociales', red);
  return data;
}

export async function actualizarRed(id, cambios) {
  const { data } = await apiGestion.put(`/api/redes-sociales/${id}`, cambios);
  return data;
}

export async function eliminarRed(id) {
  await apiGestion.delete(`/api/redes-sociales/${id}`);
}
