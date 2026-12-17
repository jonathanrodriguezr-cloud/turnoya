import { NextResponse, NextRequest, connection } from 'next/server'
import { requerirUsuario } from '@/server/auth'
import { listarCitas, crearCita } from '@/server/services/citas.service'
import { manejarError, leerJson } from '@/server/errors'

// GET /api/citas?fecha=AAAA-MM-DD  → cliente: sus citas | admin: todas
export async function GET(req: NextRequest) {
  await connection()
  try {
    const usuario = await requerirUsuario()
    const fecha = req.nextUrl.searchParams.get('fecha')
    return NextResponse.json(await listarCitas(usuario, fecha), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}

// POST /api/citas  → agendar una cita para el usuario conectado
export async function POST(req: Request) {
  try {
    const usuario = await requerirUsuario()
    const body = await leerJson(req)
    return NextResponse.json(await crearCita(usuario, body), { status: 201 })
  } catch (e) {
    return manejarError(e)
  }
}