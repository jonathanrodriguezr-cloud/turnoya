import { z } from 'zod'
import { HttpError } from '@/server/errors'
import { negocioRepo } from '@/server/repositories/negocio.repo'
import { citasRepo } from '@/server/repositories/citas.repo'
import { obtenerProfesional } from '@/server/services/profesionales.service'
import { obtenerServicio } from '@/server/services/servicios.service'
import { calcularDisponibilidad } from '@/server/services/agenda'

const consultaSchema = z.object({
  profesional: z.coerce.number().int().positive('profesional es obligatorio'),
  servicio: z.coerce.number().int().positive('servicio es obligatorio'),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato AAAA-MM-DD'),
})

export async function consultarDisponibilidad(params: unknown) {
  const { profesional, servicio, fecha } = consultaSchema.parse(params)

  const prof = await obtenerProfesional(profesional) // 404 si no existe
  const serv = await obtenerServicio(servicio) // 404 si no existe
  if (!prof.activo || !serv.activo) {
    throw new HttpError(400, 'El profesional o el servicio no están activos')
  }

  const horario = await negocioRepo.horarioDelDia(fecha)
  if (!horario) throw new HttpError(500, 'El negocio no está configurado')
  if (!horario.abre) return { fecha, horas: [], mensaje: 'El negocio no atiende ese día' }

  const ocupadas = await citasRepo.ocupadas(profesional, horario.apertura, horario.cierre)
  const libres = calcularDisponibilidad({
    apertura: horario.apertura,
    cierre: horario.cierre,
    ocupadas,
    duracionMin: serv.duracion_min,
  })

  const formatoHora = new Intl.DateTimeFormat('es-CO', {
    timeZone: horario.zona_horaria,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  return {
    fecha,
    profesional: prof.nombre,
    servicio: serv.nombre,
    duracion_min: serv.duracion_min,
    horas: libres.map((h) => ({ inicio: h.toISOString(), hora: formatoHora.format(h) })),
  }
}