import { NextResponse } from 'next/server'
import { ZodError } from 'zod'

export class HttpError extends Error {
  status: number
  detalles?: unknown
  constructor(status: number, message: string, detalles?: unknown) {
    super(message)
    this.status = status
    this.detalles = detalles
  }
}

export function manejarError(e: unknown) {
  if (e instanceof HttpError) {
    return NextResponse.json({ error: e.message, detalles: e.detalles }, { status: e.status })
  }
  if (e instanceof ZodError) {
    const detalles = e.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message }))
    return NextResponse.json({ error: 'Datos inválidos', detalles }, { status: 400 })
  }
  const codigoPg = (e as { code?: string })?.code
  if (codigoPg === '23505') {
    return NextResponse.json({ error: 'Ya existe un registro con ese valor' }, { status: 409 })
  }
  if (codigoPg === '23503') {
    return NextResponse.json({ error: 'El registro está relacionado con otros datos' }, { status: 400 })
  }
  if (codigoPg?.startsWith('22')) {
    return NextResponse.json({ error: 'Algún dato tiene un formato inválido' }, { status: 400 })
  }
  console.error(e)
  return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
}

export function parseId(valor: string) {
  const id = Number(valor)
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'El id debe ser un número entero positivo')
  }
  return id
}

export async function leerJson(req: Request): Promise<unknown> {
  try {
    return await req.json()
  } catch {
    throw new HttpError(400, 'El cuerpo de la petición debe ser JSON válido')
  }
}