import { query } from '@/server/db'

export type Negocio = {
  id: number
  nombre: string
  tipo: string
  etiqueta_profesional: string
  hora_apertura: string
  hora_cierre: string
  dias_atencion: number[]
  zona_horaria: string
}

export const negocioRepo = {
  async obtener() {
    const rows = await query<Negocio>('select * from public.negocio where id = 1')
    return rows[0] ?? null
  },

  // Convierte la fecha + horario local del negocio en instantes reales (con zona horaria)
  async horarioDelDia(fecha: string) {
    const rows = await query<{ apertura: Date; cierre: Date; abre: boolean; zona_horaria: string }>(
      `select ($1::date + hora_apertura) at time zone zona_horaria as apertura,
              ($1::date + hora_cierre)   at time zone zona_horaria as cierre,
              extract(isodow from $1::date)::int = any(dias_atencion) as abre,
              zona_horaria
       from public.negocio where id = 1`,
      [fecha]
    )
    return rows[0] ?? null
  },
}