import { query } from '@/server/db'
import type { Intervalo } from '@/server/services/agenda'

export const citasRepo = {
  async ocupadas(profesionalId: number, desde: Date, hasta: Date) {
    return query<Intervalo>(
      `select inicio, fin from public.citas
       where profesional_id = $1 and estado = 'pendiente'
         and inicio < $3 and fin > $2`,
      [profesionalId, desde, hasta]
    )
  },
}