'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, obtenerYo } from '@/lib/api'
import { formatoFecha, formatoHora, formatoPrecio, ETIQUETA_ESTADO } from '@/lib/formato'
import type { Cita, Yo } from '@/lib/tipos'

export default function MisCitas() {
  const [yo, setYo] = useState<Yo | null | undefined>(undefined) // undefined = todavía cargando
  const [citas, setCitas] = useState<Cita[]>([])
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cancelando, setCancelando] = useState<number | null>(null)

  async function cargarCitas() {
    try {
      setCitas(await api<Cita[]>('/api/citas'))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  useEffect(() => {
    obtenerYo().then((u) => {
      setYo(u)
      if (u) cargarCitas()
    })
  }, [])

  async function cancelar(cita: Cita) {
    if (!confirm(`¿Cancelar tu cita de ${cita.servicio} a las ${formatoHora(cita.inicio)}?`)) return
    setCancelando(cita.id)
    setError('')
    setMensaje('')
    try {
      await api(`/api/citas/${cita.id}`, { metodo: 'PATCH', body: { estado: 'cancelada' } })
      setMensaje('Cita cancelada')
      await cargarCitas()
    } catch (e) {
      setError((e as Error).message) // por ejemplo: menos de 2 horas de anticipación
    } finally {
      setCancelando(null)
    }
  }

  if (yo === undefined) {
    return <div className="h-40 animate-pulse rounded-xl bg-stone-200" />
  }

  if (yo === null) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold">Inicia sesión para ver tus citas</h1>
        <Link href="/login?siguiente=/mis-citas" className="mt-4 inline-block rounded-lg bg-marca-600 px-5 py-2.5 font-medium text-white">
          Iniciar sesión
        </Link>
      </div>
    )
  }

  const ahora = Date.now()
  const proximas = citas.filter((c) => c.estado === 'pendiente' && new Date(c.inicio).getTime() > ahora)
  const historial = citas.filter((c) => !proximas.includes(c)).reverse()

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Mis citas</h1>
        <Link href="/reservar" className="rounded-lg bg-marca-600 px-4 py-2 text-sm font-medium text-white hover:bg-marca-700">
          + Nueva cita
        </Link>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {mensaje && <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{mensaje}</p>}

      <section>
        <h2 className="mb-3 font-semibold">Próximas</h2>
        {proximas.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-stone-500">
            No tienes citas próximas. <Link href="/reservar" className="text-marca-700 underline">Reserva una</Link>.
          </p>
        ) : (
          <ul className="space-y-3">
            {proximas.map((c) => (
              <FilaCita key={c.id} cita={c}>
                <button
                  onClick={() => cancelar(c)}
                  disabled={cancelando === c.id}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:border-red-400 hover:text-red-700 disabled:opacity-50"
                >
                  {cancelando === c.id ? 'Cancelando…' : 'Cancelar'}
                </button>
              </FilaCita>
            ))}
          </ul>
        )}
      </section>

      {historial.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Historial</h2>
          <ul className="space-y-3">
            {historial.map((c) => <FilaCita key={c.id} cita={c} />)}
          </ul>
        </section>
      )}
    </div>
  )
}

// Componente reutilizable: una fila con los datos de la cita y su estado
function FilaCita({ cita, children }: { cita: Cita; children?: React.ReactNode }) {
  const estado = ETIQUETA_ESTADO[cita.estado]
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium capitalize">
          {formatoFecha(cita.inicio)} · {formatoHora(cita.inicio)}
        </p>
        <p className="text-sm text-stone-500">
          {cita.servicio} con {cita.profesional} · {formatoPrecio(cita.precio)}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${estado.clases}`}>{estado.texto}</span>
        {children}
      </div>
    </li>
  )
}