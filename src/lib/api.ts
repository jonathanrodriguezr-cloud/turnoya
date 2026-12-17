import type { Yo } from '@/lib/tipos'

export class ErrorApi extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Llama a nuestra API; si la respuesta no es 2xx, lanza ErrorApi con el mensaje del backend
export async function api<T>(url: string, opciones: { metodo?: string; body?: unknown } = {}): Promise<T> {
  const respuesta = await fetch(url, {
    method: opciones.metodo ?? 'GET',
    headers: opciones.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined,
    cache: 'no-store',
  })
  const datos = await respuesta.json().catch(() => null)
  if (!respuesta.ok) {
    throw new ErrorApi(respuesta.status, datos?.error ?? 'Ocurrió un error inesperado')
  }
  return datos as T
}

export async function obtenerYo(): Promise<Yo | null> {
  try {
    return await api<Yo>('/api/me')
  } catch {
    return null
  }
}