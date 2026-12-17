'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { backend } from '@/lib/backend'
import { obtenerYo } from '@/lib/api'
import type { Yo } from '@/lib/tipos'

type Modo = 'ingreso' | 'registro'

function traducirError(codigo?: string) {
  const errores: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: 'Correo o contraseña incorrectos',
    USER_ALREADY_EXISTS: 'Ese correo ya está registrado. Inicia sesión.',
    PASSWORD_TOO_SHORT: 'La contraseña debe tener al menos 8 caracteres',
  }
  return (codigo && errores[codigo]) || codigo || 'No se pudo completar la operación'
}

// Solo permite volver a rutas internas (evita redirecciones a sitios externos)
function destinoSeguro() {
  const siguiente = new URLSearchParams(window.location.search).get('siguiente')
  return siguiente && siguiente.startsWith('/') && !siguiente.startsWith('//') ? siguiente : '/'
}

export default function Login() {
  const router = useRouter()
  const [yo, setYo] = useState<Yo | null | undefined>(undefined)
  const [modo, setModo] = useState<Modo>('ingreso')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    obtenerYo().then(setYo)
  }, [])

  function validar() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Escribe un correo válido'
    if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres'
    if (modo === 'registro' && password !== confirmacion) return 'Las contraseñas no coinciden'
    return ''
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    const problema = validar()
    if (problema) return setError(problema)

    setCargando(true)
    setError('')
    const datos = { email: email.trim(), password }
    const { error } =
      modo === 'registro'
        ? await backend().auth.signUp.email(datos)
        : await backend().auth.signIn.email(datos)
    setCargando(false)

    if (error) return setError(traducirError(error.code))
    router.push(destinoSeguro()) // vuelve a donde estaba (por ejemplo, /reservar)
  }

  async function salir() {
    await backend().auth.signOut()
    setYo(null)
  }

  function cambiarModo(nuevo: Modo) {
    setModo(nuevo)
    setError('')
    setConfirmacion('')
  }

  if (yo === undefined) {
    return <div className="mx-auto h-80 max-w-sm animate-pulse rounded-2xl bg-stone-200" />
  }

  if (yo) {
    return (
      <div className="mx-auto max-w-sm space-y-4 rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold">Ya iniciaste sesión</h1>
        <p className="text-stone-600">
          {yo.email} · <span className="font-medium">{yo.rol}</span>
        </p>
        <Link href={yo.rol === 'admin' ? '/admin' : '/reservar'} className="block rounded-lg bg-marca-600 px-4 py-2.5 font-medium text-white">
          Continuar
        </Link>
        <button onClick={salir} className="w-full rounded-lg border border-stone-300 px-4 py-2.5 hover:bg-stone-100">
          Cerrar sesión
        </button>
      </div>
    )
  }

  const claseInput = 'w-full rounded-lg border border-stone-300 px-3 py-2.5 focus:border-marca-500 focus:outline-none focus:ring-2 focus:ring-marca-100'

  return (
    <div className="mx-auto max-w-sm rounded-2xl border border-stone-200 bg-white p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-marca-600 text-xl text-white">✂</div>
        <h1 className="text-xl font-bold">{modo === 'ingreso' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}</h1>
        <p className="text-sm text-stone-500">
          {modo === 'ingreso' ? 'Ingresa para reservar y ver tus citas' : 'Te toma menos de un minuto'}
        </p>
      </div>

      {/* Selector ingresar / registrarse */}
      <div className="mb-5 grid grid-cols-2 rounded-lg bg-stone-100 p-1 text-sm">
        {(['ingreso', 'registro'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => cambiarModo(m)}
            className={`rounded-md py-2 font-medium transition ${modo === m ? 'bg-white shadow-sm' : 'text-stone-500'}`}
          >
            {m === 'ingreso' ? 'Ingresar' : 'Registrarse'}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} noValidate className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Correo</span>
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@correo.com" className={claseInput} />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium">Contraseña</span>
          <input type="password" autoComplete={modo === 'ingreso' ? 'current-password' : 'new-password'}
            value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 8 caracteres" className={claseInput} />
        </label>

        {modo === 'registro' && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Confirmar contraseña</span>
            <input type="password" autoComplete="new-password" value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)} className={claseInput} />
          </label>
        )}

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button disabled={cargando} className="w-full rounded-lg bg-marca-600 px-4 py-2.5 font-medium text-white hover:bg-marca-700 disabled:opacity-50">
          {cargando ? 'Un momento…' : modo === 'ingreso' ? 'Ingresar' : 'Crear cuenta'}
        </button>
      </form>
    </div>
  )
}