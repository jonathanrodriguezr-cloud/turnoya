import { NextResponse, connection } from 'next/server'
import { listarServicios, crearServicio } from '@/server/services/servicios.service'
import { manejarError, leerJson } from '@/server/errors'

export async function GET() {
  await connection() // siempre consulta datos frescos, no una copia de la compilación
  try {
    return NextResponse.json(await listarServicios(), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}

export async function POST(req: Request) {
  try {
    // TODO: exigir rol admin (lo agregamos en el bloque de autenticación)
    const body = await leerJson(req)
    return NextResponse.json(await crearServicio(body), { status: 201 })
  } catch (e) {
    return manejarError(e)
  }
}