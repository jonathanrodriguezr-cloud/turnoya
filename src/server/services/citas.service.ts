import { z } from 'zod'
import { HttpError } from '@/server/errors'
import { transaccion } from '@/server/db'
import { citasRepo } from '@/server/repositories/citas.repo'
import { negocioRepo } from '@/server/repositories/negocio.repo'
import { obtenerServicio } from '@/server/services/servicios.service'
import { obtenerProfesional } from '@/server/services/profesionales.service'
import { sumarMinutos } from '@/server/services/agenda'
import type { Usuario } from '@/server/auth'

const MAX_CITAS_PENDIENTES = 2
const HORAS_MINIMAS_PARA_CANCELAR = 2

const crearCitaSchema = z.object({
  servicio_id: z.number().int().positive('servicio_id es obligatorio'),
  profesional_id: z.number().int().positive('profesional_id es obligatorio'),
  inicio: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'inicio debe ser una fecha y hora válida (ISO 8601)'),
  notas: z.string().trim().max(300, 'Máximo 300 caracteres').optional().nullable(),
})

const cambioEstadoSchema = z.object({
  estado: z.enum(['cancelada', 'atendida', 'no_asistio']),
})

const fechaSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato AAAA-MM-DD')
  .nullable()

// Fecha (AAAA-MM-DD) en la zona horaria del negocio
function fechaLocal(fecha: Date, zona: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(fecha)
}

export async function crearCita(usuario: Usuario, body: unknown) {
  const datos = crearCitaSchema.parse(body)
  const inicio = new Date(datos.inicio)

  // 1. El servicio y el profesional existen (404) y están activos (400)
  const servicio = await obtenerServicio(datos.servicio_id)
  const profesional = await obtenerProfesional(datos.profesional_id)
  if (!servicio.activo || !profesional.activo) {
    throw new HttpError(400, 'El servicio o el profesional no están activos')
  }

  // 2. No se agenda en el pasado
  if (inicio <= new Date()) {
    throw new HttpError(400, 'No se puede agendar una cita en el pasado')
  }
  const fin = sumarMinutos(inicio, servicio.duracion_min)

  // 3. Día y horario de atención del negocio
  const negocio = await negocioRepo.obtener()
  if (!negocio) throw new HttpError(500, 'El negocio no está configurado')
  const horario = await negocioRepo.horarioDelDia(fechaLocal(inicio, negocio.zona_horaria))
  if (!horario || !horario.abre) {
    throw new HttpError(400, 'El negocio no atiende ese día')
  }
  if (inicio < horario.apertura || fin > horario.cierre) {
    throw new HttpError(400, 'La cita está fuera del horario de atención')
  }

  // 4. Límite de citas pendientes por cliente
  if ((await citasRepo.contarPendientesFuturas(usuario.id)) >= MAX_CITAS_PENDIENTES) {
    throw new HttpError(400, `Ya tienes ${MAX_CITAS_PENDIENTES} citas pendientes; cancela una para agendar otra`)
  }

  // 5. Sin cruces: se bloquea la agenda del profesional, se verifica y se guarda
  const cita = await transaccion(async (cliente) => {
    await citasRepo.bloquearProfesionalTx(cliente, profesional.id)
    if ((await citasRepo.contarCrucesTx(cliente, profesional.id, inicio, fin)) > 0) {
      throw new HttpError(409, 'Ese horario ya está ocupado con este profesional')
    }
    return citasRepo.insertarTx(cliente, {
      clienteId: usuario.id,
      servicioId: servicio.id,
      profesionalId: profesional.id,
      inicio,
      fin,
      notas: datos.notas ?? null,
    })
  })

  return (await citasRepo.obtener(cita.id))!
}

// El admin ve todas las citas; el cliente solo las suyas. Filtro opcional por fecha.
export async function listarCitas(usuario: Usuario, fecha: string | null) {
  const fechaValida = fechaSchema.parse(fecha)
  return citasRepo.listar({
    clienteId: usuario.rol === 'admin' ? null : usuario.id,
    fecha: fechaValida,
  })
}

export async function obtenerCita(usuario: Usuario, id: number) {
  const cita = await citasRepo.obtener(id)
  if (!cita) throw new HttpError(404, 'Cita no encontrada')
  if (usuario.rol !== 'admin' && cita.cliente_id !== usuario.id) {
    throw new HttpError(403, 'No puedes ver citas de otros clientes')
  }
  return cita
}

export async function cambiarEstadoCita(usuario: Usuario, id: number, body: unknown) {
  const { estado } = cambioEstadoSchema.parse(body)
  const cita = await obtenerCita(usuario, id) // 404 o 403

  // Solo se cambia una cita pendiente (no se puede "des-cancelar")
  if (cita.estado !== 'pendiente') {
    throw new HttpError(400, `La cita ya está ${cita.estado} y no se puede cambiar`)
  }

  if (usuario.rol !== 'admin') {
    if (estado !== 'cancelada') {
      throw new HttpError(403, 'Solo el administrador puede marcar una cita como atendida o no asistió')
    }
    const horasFaltantes = (cita.inicio.getTime() - Date.now()) / 3_600_000
    if (horasFaltantes < HORAS_MINIMAS_PARA_CANCELAR) {
      throw new HttpError(
        400,
        `Solo puedes cancelar con al menos ${HORAS_MINIMAS_PARA_CANCELAR} horas de anticipación`
      )
    }
  }

  await citasRepo.actualizarEstado(id, estado)
  return (await citasRepo.obtener(id))!
}

export async function eliminarCita(id: number) {
  const borrada = await citasRepo.eliminar(id)
  if (!borrada) throw new HttpError(404, 'Cita no encontrada')
}