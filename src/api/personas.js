// Personas: /api/usuarios en el servicio de gestión.
// El borrado es lógico (estado = 0) y la edad la calcula el servidor.

import { apiGestion } from './cliente';

export async function listarPersonas() {
  const { data } = await apiGestion.get('/api/usuarios');
  return data;
}

export async function obtenerPersona(id) {
  const { data } = await apiGestion.get(`/api/usuarios/${id}`);
  return data;
}

export async function crearPersona(persona) {
  const { data } = await apiGestion.post('/api/usuarios', persona);
  return data;
}

export async function actualizarPersona(id, cambios) {
  const { data } = await apiGestion.put(`/api/usuarios/${id}`, cambios);
  return data;
}

export async function eliminarPersona(id) {
  await apiGestion.delete(`/api/usuarios/${id}`);
}
