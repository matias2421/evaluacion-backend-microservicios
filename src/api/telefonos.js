// Teléfonos: /api/telefonos en el servicio de gestión.

import { apiGestion } from './cliente';

export const TIPOS_TELEFONO = ['Celular', 'Fijo', 'Trabajo', 'Otro'];

export async function listarTelefonos() {
  const { data } = await apiGestion.get('/api/telefonos');
  return data;
}

export async function telefonosDePersona(usuarioId) {
  const { data } = await apiGestion.get(`/api/telefonos/usuario/${usuarioId}`);
  return data;
}

export async function crearTelefono(telefono) {
  const { data } = await apiGestion.post('/api/telefonos', telefono);
  return data;
}

export async function actualizarTelefono(id, cambios) {
  const { data } = await apiGestion.put(`/api/telefonos/${id}`, cambios);
  return data;
}

export async function eliminarTelefono(id) {
  await apiGestion.delete(`/api/telefonos/${id}`);
}
