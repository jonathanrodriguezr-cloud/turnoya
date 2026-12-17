import { NextResponse, connection } from 'next/server'
import {
  obtenerProfesional,
  actualizarProfesional,
  eliminarProfesional,
} from '@/server/services/profesionales.service'
import { manejarError, parseId, leerJson } from '@/server/errors'
import { requerirAdmin } from '@/server/auth'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Ctx) {
  await connection()
  try {
    const id = parseId((await params).id)
    return NextResponse.json(await obtenerProfesional(id), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}

export async function PUT(req: Request, { params }: Ctx) {
  try {
    await requerirAdmin()
    const id = parseId((await params).id)
    const body = await leerJson(req)
    return NextResponse.json(await actualizarProfesional(id, body), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    await requerirAdmin()
    const id = parseId((await params).id)
    await eliminarProfesional(id)
    return NextResponse.json({ mensaje: 'Profesional eliminado' }, { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}