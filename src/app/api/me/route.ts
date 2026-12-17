import { NextResponse, connection } from 'next/server'
import { requerirUsuario } from '@/server/auth'
import { manejarError } from '@/server/errors'

export async function GET() {
  await connection()
  try {
    return NextResponse.json(await requerirUsuario(), { status: 200 })
  } catch (e) {
    return manejarError(e)
  }
}