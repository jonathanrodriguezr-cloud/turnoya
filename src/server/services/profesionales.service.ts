import { z } from 'zod'
import { profesionalesRepo } from '@/server/repositories/profesionales.repo'
import { HttpError } from '@/server/errors'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TELEFONO = /^[0-9+\s-]{7,20}$/

export const profesionalSchema = z.object({
  nombre: z.string().trim().min(3, 'Mínimo 3 caracteres').max(80, 'Máximo 80 caracteres'),
  especialidad: z.string().trim().max(120, 'Máximo 120 caracteres').optional().nullable(),
  telefono: z.string().trim().regex(TELEFONO, 'Teléfono inválido').optional().nullable(),
  email: z.string().trim().regex(EMAIL, 'Correo inválido').optional().nullable(),
  activo: z.boolean().optional(),
})

export async function listarProfesionales(soloActivos = true) {
  return profesionalesRepo.listar(soloActivos)
}

export async function obtenerProfesional(id: number) {
  const profesional = await profesionalesRepo.obtener(id)
  if (!profesional) throw new HttpError(404, 'Profesional no encontrado')
  return profesional
}

export async function crearProfesional(body: unknown) {
  const datos = profesionalSchema.parse(body)
  return profesionalesRepo.crear(datos)
}

export async function actualizarProfesional(id: number, body: unknown) {
  const datos = profesionalSchema.parse(body)
  const profesional = await profesionalesRepo.actualizar(id, datos)
  if (!profesional) throw new HttpError(404, 'Profesional no encontrado')
  return profesional
}

export async function eliminarProfesional(id: number) {
  await obtenerProfesional(id) // 404 si no existe
  if ((await profesionalesRepo.contarCitasFuturas(id)) > 0) {
    throw new HttpError(400, 'No se puede eliminar: el profesional tiene citas pendientes')
  }
  await profesionalesRepo.eliminar(id)
}