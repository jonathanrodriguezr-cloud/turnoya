import { NextResponse, connection } from 'next/server'
import { listarProfesionales, crearProfesional } from '@/server/services/profesionales.service'
import { manejarError, leerJson } from '@/server/errors'

export async function GET() {
  await connection()
  try {
    return NextResponse.json(await listarProfesionales(), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}

export async function POST(req: Request) {
  try {
    // TODO: exigir rol admin (bloque de autenticación)
    const body = await leerJson(req)
    return NextResponse.json(await crearProfesional(body), { status: 201 })
  } catch (e) {
    return manejarError(e)
  }
}