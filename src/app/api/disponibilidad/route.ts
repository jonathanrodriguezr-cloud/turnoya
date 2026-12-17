import { NextResponse, NextRequest, connection } from 'next/server'
import { consultarDisponibilidad } from '@/server/services/disponibilidad.service'
import { manejarError } from '@/server/errors'

export async function GET(req: NextRequest) {
  await connection()
  try {
    const sp = req.nextUrl.searchParams
    const data = await consultarDisponibilidad({
      profesional: sp.get('profesional'),
      servicio: sp.get('servicio'),
      fecha: sp.get('fecha'),
    })
    return NextResponse.json(data, { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}