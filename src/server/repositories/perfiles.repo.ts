import { query } from '@/server/db'

export type Rol = 'cliente' | 'admin'

export type Perfil = {
  usuario_id: string
  nombre: string
  telefono: string | null
  rol: Rol
  creado_en: string
}

export const perfilesRepo = {
  // Crea el perfil la primera vez que el usuario llega a la API (rol cliente por defecto)
  async asegurar(usuarioId: string, nombre: string) {
    const rows = await query<Perfil>(
      `insert into public.perfiles (usuario_id, nombre)
       values ($1, $2)
       on conflict (usuario_id) do update set usuario_id = excluded.usuario_id
       returning *`,
      [usuarioId, nombre]
    )
    return rows[0]
  },
}