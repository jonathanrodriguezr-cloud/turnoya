import { query } from '@/server/db'

export type Profesional = {
  id: number
  nombre: string
  especialidad: string | null
  telefono: string | null
  email: string | null
  activo: boolean
  creado_en: string
}

export type ProfesionalInput = {
  nombre: string
  especialidad?: string | null
  telefono?: string | null
  email?: string | null
  activo?: boolean
}

export const profesionalesRepo = {
  async listar(soloActivos: boolean) {
    const filtro = soloActivos ? 'where activo' : ''
    return query<Profesional>(`select * from public.profesionales ${filtro} order by nombre`)
  },

  async obtener(id: number) {
    const rows = await query<Profesional>('select * from public.profesionales where id = $1', [id])
    return rows[0] ?? null
  },

  async crear(d: ProfesionalInput) {
    const rows = await query<Profesional>(
      `insert into public.profesionales (nombre, especialidad, telefono, email, activo)
       values ($1, $2, $3, $4, coalesce($5, true)) returning *`,
      [d.nombre, d.especialidad ?? null, d.telefono ?? null, d.email ?? null, d.activo ?? null]
    )
    return rows[0]
  },

  async actualizar(id: number, d: ProfesionalInput) {
    const rows = await query<Profesional>(
      `update public.profesionales
       set nombre = $2, especialidad = $3, telefono = $4, email = $5,
           activo = coalesce($6, activo)
       where id = $1 returning *`,
      [id, d.nombre, d.especialidad ?? null, d.telefono ?? null, d.email ?? null, d.activo ?? null]
    )
    return rows[0] ?? null
  },

  async eliminar(id: number) {
    const rows = await query('delete from public.profesionales where id = $1 returning id', [id])
    return rows.length > 0
  },

  async contarCitasFuturas(id: number) {
    const rows = await query<{ total: number }>(
      `select count(*) as total from public.citas
       where profesional_id = $1 and estado = 'pendiente' and inicio > now()`,
      [id]
    )
    return rows[0].total
  },
}