import { z } from 'zod'
import { serviciosRepo } from '@/server/repositories/servicios.repo'
import { HttpError } from '@/server/errors'

export const servicioSchema = z.object({
  nombre: z.string().trim().min(3, 'Mínimo 3 caracteres').max(80, 'Máximo 80 caracteres'),
  duracion_min: z.number().int().min(10, 'Mínimo 10 minutos').max(240, 'Máximo 240 minutos'),
  precio: z.number().int().positive('El precio debe ser mayor a 0'),
  activo: z.boolean().optional(),
})

export async function listarServicios(soloActivos = true) {
  return serviciosRepo.listar(soloActivos)
}

export async function obtenerServicio(id: number) {
  const servicio = await serviciosRepo.obtener(id)
  if (!servicio) throw new HttpError(404, 'Servicio no encontrado')
  return servicio
}

export async function crearServicio(body: unknown) {
  const datos = servicioSchema.parse(body)
  return serviciosRepo.crear(datos)
}

export async function actualizarServicio(id: number, body: unknown) {
  const datos = servicioSchema.parse(body)
  const servicio = await serviciosRepo.actualizar(id, datos)
  if (!servicio) throw new HttpError(404, 'Servicio no encontrado')
  return servicio
}

export async function eliminarServicio(id: number) {
  await obtenerServicio(id) // 404 si no existe
  if ((await serviciosRepo.contarCitasFuturas(id)) > 0) {
    throw new HttpError(400, 'No se puede eliminar: el servicio tiene citas pendientes')
  }
  await serviciosRepo.eliminar(id)
}