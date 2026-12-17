import { NextResponse, connection } from 'next/server'
import { negocioRepo } from '@/server/repositories/negocio.repo'
import { manejarError, HttpError } from '@/server/errors'

export async function GET() {
  await connection()
  try {
    const negocio = await negocioRepo.obtener()
    if (!negocio) throw new HttpError(500, 'El negocio no está configurado')
    return NextResponse.json(negocio, { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}