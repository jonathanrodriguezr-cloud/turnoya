'use client'

import { useEffect, useState } from 'react'
import { backend } from '@/lib/backend'

type Yo = { id: string; email: string; nombre: string; rol: string }

function traducirError(codigo?: string) {
  const errores: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: 'Correo o contraseña incorrectos',
    USER_ALREADY_EXISTS: 'Ese correo ya está registrado',
    PASSWORD_TOO_SHORT: 'La contraseña debe tener al menos 8 caracteres',
  }
  return (codigo && errores[codigo]) || codigo || 'No se pudo completar la operación'
}

export default function LoginPage() {
  const [yo, setYo] = useState<Yo | null>(null)
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  async function cargarYo() {
    const res = await fetch('/api/me')
    setYo(res.ok ? await res.json() : null)
  }

  useEffect(() => {
    cargarYo()
  }, [])

  async function enviar(form: FormData, modo: 'registro' | 'ingreso') {
    setCargando(true)
    setMensaje('')
    const datos = { email: String(form.get('email')), password: String(form.get('password')) }
    const { error } =
      modo === 'registro'
        ? await backend().auth.signUp.email(datos)
        : await backend().auth.signIn.email(datos)
    setCargando(false)
    if (error) return setMensaje(traducirError(error.code))
    await cargarYo()
  }

  async function salir() {
    await backend().auth.signOut()
    setYo(null)
  }

  if (yo) {
    return (
      <main className="mx-auto mt-16 max-w-sm rounded-xl border p-6 space-y-3">
        <h1 className="text-xl font-bold">Sesión iniciada</h1>
        <p>Correo: {yo.email}</p>
        <p>Rol: <strong>{yo.rol}</strong></p>
        <button onClick={salir} className="w-full rounded-lg border px-4 py-2">
          Cerrar sesión
        </button>
      </main>
    )
  }

  return (
    <main className="mx-auto mt-16 max-w-sm rounded-xl border p-6">
      <h1 className="mb-4 text-xl font-bold">TurnoYa · Ingresar</h1>
      <form action={(f) => enviar(f, 'ingreso')} className="space-y-3">
        <input name="email" type="email" placeholder="Correo" required
          className="w-full rounded-lg border px-3 py-2" />
        <input name="password" type="password" placeholder="Contraseña (mínimo 8)" required minLength={8}
          className="w-full rounded-lg border px-3 py-2" />
        <button disabled={cargando} className="w-full rounded-lg bg-black px-4 py-2 text-white disabled:opacity-50">
          Iniciar sesión
        </button>
        <button disabled={cargando} formAction={(f) => enviar(f, 'registro')}
          className="w-full rounded-lg border px-4 py-2 disabled:opacity-50">
          Crear cuenta
        </button>
        {mensaje && <p className="text-sm text-red-600">{mensaje}</p>}
      </form>
    </main>
  )
}