'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { LogOut, Scissors } from 'lucide-react'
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

const botonPrincipal =
  'w-full rounded-full bg-marca-600 px-4 py-3 text-center font-display uppercase tracking-wide text-white transition hover:bg-marca-700 disabled:opacity-50'

const claseInput =
  'w-full rounded-full border border-linea bg-white px-4 py-2.5 focus:border-tinta focus:outline-none focus:ring-2 focus:ring-marca-100'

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
    return <div className="mx-auto h-96 max-w-sm animate-pulse rounded-2xl bg-linea" />
  }

  if (yo) {
    return (
      <div className="mx-auto max-w-sm space-y-4 rounded-2xl border-2 border-tinta bg-white p-8 text-center">
        <h1 className="font-display text-3xl uppercase">Ya estás adentro</h1>
        <p className="text-slate-600">
          {yo.email} · <span className="font-medium">{yo.rol}</span>
        </p>
        <Link href={yo.rol === 'admin' ? '/admin' : '/reservar'} className={`block ${botonPrincipal}`}>
          Continuar
        </Link>
        <button onClick={salir} className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-linea px-4 py-2.5 font-display uppercase tracking-wide hover:border-tinta">
          <LogOut size={16} aria-hidden="true" /> Cerrar sesión
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-sm rounded-2xl border-2 border-tinta bg-white p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-marca-600 text-white">
          <Scissors size={26} aria-hidden="true" />
        </div>
        <h1 className="font-display text-3xl uppercase">
          {modo === 'ingreso' ? 'Bienvenido de nuevo' : 'Únete a TurnoYa'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {modo === 'ingreso' ? 'Ingresa para reservar y ver tus citas' : 'Crear tu cuenta toma menos de un minuto'}
        </p>
      </div>

      {/* Selector ingresar / registrarse */}
      <div className="mb-6 grid grid-cols-2 rounded-full bg-crema p-1">
        {(['ingreso', 'registro'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => cambiarModo(m)}
            className={`rounded-full py-2 font-display text-sm uppercase tracking-wide transition ${
              modo === m ? 'bg-tinta text-crema' : 'text-slate-500 hover:text-tinta'
            }`}
          >
            {m === 'ingreso' ? 'Ingresar' : 'Registrarse'}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} noValidate className="space-y-4">
        <label className="block">
          <span className="mb-1 block font-display text-sm uppercase tracking-wide">Correo</span>
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@correo.com" className={claseInput} />
        </label>

        <label className="block">
          <span className="mb-1 block font-display text-sm uppercase tracking-wide">Contraseña</span>
          <input type="password" autoComplete={modo === 'ingreso' ? 'current-password' : 'new-password'}
            value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 8 caracteres" className={claseInput} />
        </label>

        {modo === 'registro' && (
          <label className="block">
            <span className="mb-1 block font-display text-sm uppercase tracking-wide">Confirmar contraseña</span>
            <input type="password" autoComplete="new-password" value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)} className={claseInput} />
          </label>
        )}

        {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

        <button disabled={cargando} className={botonPrincipal}>
          {cargando ? 'Un momento…' : modo === 'ingreso' ? 'Ingresar' : 'Crear cuenta'}
        </button>
      </form>
    </div>
  )
}