import { NextResponse, connection } from 'next/server'
import { obtenerServicio, actualizarServicio, eliminarServicio } from '@/server/services/servicios.service'
import { manejarError, parseId, leerJson } from '@/server/errors'
import { requerirAdmin } from '@/server/auth'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Ctx) {
  await connection()
  try {
    const id = parseId((await params).id)
    return NextResponse.json(await obtenerServicio(id), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}

export async function PUT(req: Request, { params }: Ctx) {
  try {
    await requerirAdmin()
    const id = parseId((await params).id)
    const body = await leerJson(req)
    return NextResponse.json(await actualizarServicio(id, body), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    await requerirAdmin()
    const id = parseId((await params).id)
    await eliminarServicio(id)
    return NextResponse.json({ mensaje: 'Servicio eliminado' }, { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}