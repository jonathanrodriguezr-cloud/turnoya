import { query } from '@/server/db'

export type Servicio = {
  id: number
  nombre: string
  duracion_min: number
  precio: number
  activo: boolean
  creado_en: string
}

export type ServicioInput = {
  nombre: string
  duracion_min: number
  precio: number
  activo?: boolean
}

export const serviciosRepo = {
  async listar(soloActivos: boolean) {
    const filtro = soloActivos ? 'where activo' : ''
    return query<Servicio>(`select * from public.servicios ${filtro} order by nombre`)
  },

  async obtener(id: number) {
    const rows = await query<Servicio>('select * from public.servicios where id = $1', [id])
    return rows[0] ?? null
  },

  async crear(d: ServicioInput) {
    const rows = await query<Servicio>(
      `insert into public.servicios (nombre, duracion_min, precio, activo)
       values ($1, $2, $3, coalesce($4, true)) returning *`,
      [d.nombre, d.duracion_min, d.precio, d.activo ?? null]
    )
    return rows[0]
  },

  async actualizar(id: number, d: ServicioInput) {
    const rows = await query<Servicio>(
      `update public.servicios
       set nombre = $2, duracion_min = $3, precio = $4, activo = coalesce($5, activo)
       where id = $1 returning *`,
      [id, d.nombre, d.duracion_min, d.precio, d.activo ?? null]
    )
    return rows[0] ?? null
  },

  async eliminar(id: number) {
    const rows = await query('delete from public.servicios where id = $1 returning id', [id])
    return rows.length > 0
  },

  async contarCitasFuturas(id: number) {
    const rows = await query<{ total: number }>(
      `select count(*) as total from public.citas
       where servicio_id = $1 and estado = 'pendiente' and inicio > now()`,
      [id]
    )
    return rows[0].total
  },
}