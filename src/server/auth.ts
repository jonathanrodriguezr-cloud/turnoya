import { cookies } from 'next/headers'
import { createServerAuth } from '@aws-amplifygen3/auth-js/server'
import { HttpError } from '@/server/errors'
import { perfilesRepo, type Rol } from '@/server/repositories/perfiles.repo'

export type Usuario = { id: string; email: string; nombre: string; rol: Rol }

// Lee el usuario de la respuesta de getUser sin depender de su forma exacta
function extraerUsuario(data: unknown) {
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  const u = (d.user && typeof d.user === 'object' ? d.user : d) as Record<string, unknown>
  if (typeof u.id !== 'string' && typeof u.id !== 'number') return null
  return {
    id: String(u.id),
    email: typeof u.email === 'string' ? u.email : '',
    nombre: typeof u.name === 'string' ? u.name : '',
  }
}

export async function obtenerUsuario(): Promise<Usuario | null> {
  try {
    const auth = createServerAuth({
      baseUrl: `${process.env.AMPLIFY_BACKEND_URL}/auth`,
      publishableKey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!,
      cookies: await cookies(),
    })
    const { data } = await auth.getUser()
    const u = extraerUsuario(data)
    if (!u) return null
    const perfil = await perfilesRepo.asegurar(u.id, u.nombre || u.email)
    return { id: u.id, email: u.email, nombre: perfil.nombre, rol: perfil.rol }
  } catch {
    return null
  }
}

export async function requerirUsuario() {
  const usuario = await obtenerUsuario()
  if (!usuario) throw new HttpError(401, 'Debes iniciar sesión')
  return usuario
}

export async function requerirAdmin() {
  const usuario = await requerirUsuario()
  if (usuario.rol !== 'admin') {
    throw new HttpError(403, 'Solo un administrador puede hacer esto')
  }
  return usuario
}