import type { PoolClient } from 'pg'
import { query } from '@/server/db'
import type { Intervalo } from '@/server/services/agenda'

export type EstadoCita = 'pendiente' | 'atendida' | 'cancelada' | 'no_asistio'

export type Cita = {
  id: number
  cliente_id: string
  servicio_id: number
  profesional_id: number
  inicio: Date
  fin: Date
  estado: EstadoCita
  notas: string | null
  creado_en: Date
}

// La cita con los nombres que necesita la pantalla
export type CitaDetalle = Cita & {
  servicio: string
  precio: number
  profesional: string
  cliente: string | null
}

const SELECT_DETALLE = `
  select c.*, s.nombre as servicio, s.precio, p.nombre as profesional, pf.nombre as cliente
  from public.citas c
  join public.servicios s      on s.id = c.servicio_id
  join public.profesionales p  on p.id = c.profesional_id
  left join public.perfiles pf on pf.usuario_id = c.cliente_id
  cross join public.negocio n
`

export const citasRepo = {
  // Usado por la disponibilidad: citas pendientes de un profesional en un rango
  async ocupadas(profesionalId: number, desde: Date, hasta: Date) {
    return query<Intervalo>(
      `select inicio, fin from public.citas
       where profesional_id = $1 and estado = 'pendiente'
         and inicio < $3 and fin > $2`,
      [profesionalId, desde, hasta]
    )
  },

  // Lista con filtros opcionales: por cliente (null = todos) y por fecha local del negocio
  async listar(filtros: { clienteId: string | null; fecha: string | null }) {
    return query<CitaDetalle>(
      `${SELECT_DETALLE}
       where ($1::text is null or c.cliente_id = $1)
         and ($2::date is null or (c.inicio at time zone n.zona_horaria)::date = $2::date)
       order by c.inicio`,
      [filtros.clienteId, filtros.fecha]
    )
  },

  async obtener(id: number) {
    const rows = await query<CitaDetalle>(`${SELECT_DETALLE} where c.id = $1`, [id])
    return rows[0] ?? null
  },

  async contarPendientesFuturas(clienteId: string) {
    const rows = await query<{ total: number }>(
      `select count(*) as total from public.citas
       where cliente_id = $1 and estado = 'pendiente' and inicio > now()`,
      [clienteId]
    )
    return rows[0].total
  },

  async actualizarEstado(id: number, estado: EstadoCita) {
    const rows = await query<Cita>(
      'update public.citas set estado = $2 where id = $1 returning *',
      [id, estado]
    )
    return rows[0] ?? null
  },

  async eliminar(id: number) {
    const rows = await query('delete from public.citas where id = $1 returning id', [id])
    return rows.length > 0
  },

  // ---- Operaciones dentro de una transacción (para agendar sin cruces) ----

  // Bloquea la agenda del profesional hasta que termine la transacción
  async bloquearProfesionalTx(cliente: PoolClient, profesionalId: number) {
    await cliente.query('select pg_advisory_xact_lock($1)', [profesionalId])
  },

  async contarCrucesTx(cliente: PoolClient, profesionalId: number, inicio: Date, fin: Date) {
    const { rows } = await cliente.query<{ total: number }>(
      `select count(*) as total from public.citas
       where profesional_id = $1 and estado = 'pendiente'
         and inicio < $3 and fin > $2`,
      [profesionalId, inicio, fin]
    )
    return rows[0].total
  },

  async insertarTx(
    cliente: PoolClient,
    d: { clienteId: string; servicioId: number; profesionalId: number; inicio: Date; fin: Date; notas: string | null }
  ) {
    const { rows } = await cliente.query<Cita>(
      `insert into public.citas (cliente_id, servicio_id, profesional_id, inicio, fin, notas)
       values ($1, $2, $3, $4, $5, $6) returning *`,
      [d.clienteId, d.servicioId, d.profesionalId, d.inicio, d.fin, d.notas]
    )
    return rows[0]
  },
}