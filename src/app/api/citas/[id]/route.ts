import { NextResponse, connection } from 'next/server'
import { requerirUsuario, requerirAdmin } from '@/server/auth'
import { obtenerCita, cambiarEstadoCita, eliminarCita } from '@/server/services/citas.service'
import { manejarError, parseId, leerJson } from '@/server/errors'

type Ctx = { params: Promise<{ id: string }> }

// GET /api/citas/:id  → detalle (dueño o admin)
export async function GET(_req: Request, { params }: Ctx) {
  await connection()
  try {
    const usuario = await requerirUsuario()
    const id = parseId((await params).id)
    return NextResponse.json(await obtenerCita(usuario, id), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}

// PATCH /api/citas/:id  { "estado": "cancelada" | "atendida" | "no_asistio" }
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const usuario = await requerirUsuario()
    const id = parseId((await params).id)
    const body = await leerJson(req)
    return NextResponse.json(await cambiarEstadoCita(usuario, id, body), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}

// DELETE /api/citas/:id  → solo admin
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    await requerirAdmin()
    const id = parseId((await params).id)
    await eliminarCita(id)
    return NextResponse.json({ mensaje: 'Cita eliminada' }, { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}