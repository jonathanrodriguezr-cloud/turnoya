'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { CalendarPlus, Clock, User } from 'lucide-react'
import { api, obtenerYo } from '@/lib/api'
import { formatoHora, formatoPrecio, hoyLocal, ETIQUETA_ESTADO } from '@/lib/formato'
import type { Cita, Yo } from '@/lib/tipos'

const ZONA = 'America/Bogota'

// Separa la fecha de la cita en partes para el bloque de calendario
function partesFecha(iso: string) {
  const f = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('es-CO', { timeZone: ZONA, ...o }).format(new Date(iso)).replace('.', '')
  return { mes: f({ month: 'short' }), dia: f({ day: 'numeric' }), semana: f({ weekday: 'short' }) }
}

// "Hoy", "Mañana" o "Faltan X días", calculado en hora de Colombia
function cuantoFalta(iso: string) {
  const fechaCita = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date(iso))
  const dias = Math.round((Date.parse(fechaCita) - Date.parse(hoyLocal())) / 86_400_000)
  if (dias <= 0) return 'Hoy'
  if (dias === 1) return 'Mañana'
  return `Faltan ${dias} días`
}

export default function MisCitas() {
  const [yo, setYo] = useState<Yo | null | undefined>(undefined)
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
      setError((e as Error).message)
    } finally {
      setCancelando(null)
    }
  }

  if (yo === undefined) {
    return <div className="h-48 animate-pulse rounded-2xl bg-linea" />
  }

  if (yo === null) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border-2 border-tinta bg-white p-8 text-center">
        <h1 className="font-display text-3xl uppercase">Tus citas te esperan</h1>
        <p className="mt-2 text-slate-600">Inicia sesión para verlas y gestionarlas.</p>
        <Link href="/login?siguiente=/mis-citas" className="mt-5 inline-block rounded-full bg-marca-600 px-6 py-3 font-display uppercase tracking-wide text-white hover:bg-marca-700">
          Iniciar sesión
        </Link>
      </div>
    )
  }

  const ahora = Date.now()
  const proximas = citas.filter((c) => c.estado === 'pendiente' && new Date(c.inicio).getTime() > ahora)
  const historial = citas.filter((c) => !proximas.includes(c)).reverse()

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl uppercase">Mis citas</h1>
        <Link href="/reservar" className="flex items-center gap-2 rounded-full bg-marca-600 px-5 py-2.5 font-display uppercase tracking-wide text-white hover:bg-marca-700">
          <CalendarPlus size={18} aria-hidden="true" /> Nueva cita
        </Link>
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {mensaje && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{mensaje}</p>}

      {/* Próximas */}
      <section>
        <h2 className="mb-4 font-display text-xl uppercase text-slate-600">Próximas</h2>
        {proximas.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-linea p-10 text-center">
            <CalendarPlus size={32} className="mx-auto text-slate-400" aria-hidden="true" />
            <p className="mt-3 font-display text-xl uppercase">Sin citas por ahora</p>
            <p className="mt-1 text-slate-600">Tu próximo turno está a un minuto de distancia.</p>
            <Link href="/reservar" className="mt-4 inline-block rounded-full border-2 border-tinta px-5 py-2 font-display text-sm uppercase tracking-wide hover:bg-tinta hover:text-crema">
              Reservar ahora
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {proximas.map((c) => {
              const { mes, dia, semana } = partesFecha(c.inicio)
              return (
                <li key={c.id} className="flex flex-col gap-4 rounded-2xl border border-linea bg-white p-5 sm:flex-row sm:items-center">
                  {/* Bloque de calendario */}
                  <div className="w-20 shrink-0 rounded-xl border-2 border-tinta text-center">
                    <p className="rounded-t-lg bg-tinta py-0.5 font-display text-xs uppercase tracking-wider text-crema">{mes}</p>
                    <p className="font-display text-3xl leading-tight">{dia}</p>
                    <p className="pb-1 text-xs uppercase text-slate-500">{semana}</p>
                  </div>

                  <div className="flex-1">
                    <p className="font-display text-xl uppercase">{c.servicio}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span className="flex items-center gap-1"><Clock size={15} aria-hidden="true" /> {formatoHora(c.inicio)}–{formatoHora(c.fin)}</span>
                      <span className="flex items-center gap-1"><User size={15} aria-hidden="true" /> {c.profesional}</span>
                      <span>{formatoPrecio(c.precio)}</span>
                    </p>
                    <span className="mt-2 inline-block rounded-full bg-marca-100 px-3 py-0.5 text-xs font-medium text-marca-700">
                      {cuantoFalta(c.inicio)}
                    </span>
                  </div>

                  <button
                    onClick={() => cancelar(c)}
                    disabled={cancelando === c.id}
                    className="rounded-full border-2 border-linea px-5 py-2 font-display text-sm uppercase tracking-wide transition hover:border-red-500 hover:text-red-600 disabled:opacity-50"
                  >
                    {cancelando === c.id ? 'Cancelando…' : 'Cancelar'}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* Historial */}
      {historial.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl uppercase text-slate-600">Historial</h2>
          <ul className="divide-y divide-linea rounded-2xl border border-linea bg-white">
            {historial.map((c) => {
              const estado = ETIQUETA_ESTADO[c.estado]
              const { mes, dia } = partesFecha(c.inicio)
              return (
                <li key={c.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="font-medium">
                      <span className="capitalize">{dia} {mes}</span> · {c.servicio}
                    </p>
                    <p className="text-sm text-slate-500">{c.profesional} · {formatoHora(c.inicio)}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${estado.clases}`}>{estado.texto}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}