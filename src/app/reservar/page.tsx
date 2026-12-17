'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, obtenerYo, ErrorApi } from '@/lib/api'
import { formatoPrecio, formatoFecha, formatoHora, hoyLocal } from '@/lib/formato'
import type { Servicio, Profesional, Disponibilidad, HoraLibre, Cita, Yo } from '@/lib/tipos'

const PASOS = ['Servicio', 'Profesional', 'Fecha y hora', 'Confirmar']

export default function Reservar() {
  const [yo, setYo] = useState<Yo | null>(null)
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [profesionales, setProfesionales] = useState<Profesional[]>([])
  const [paso, setPaso] = useState(1)
  const [servicioId, setServicioId] = useState<number | null>(null)
  const [profesionalId, setProfesionalId] = useState<number | null>(null)
  const [fecha, setFecha] = useState('')
  const [hoy, setHoy] = useState('')
  const [hora, setHora] = useState<HoraLibre | null>(null)
  const [disp, setDisp] = useState<Disponibilidad | null>(null)
  const [cargandoHoras, setCargandoHoras] = useState(false)
  const [recargar, setRecargar] = useState(0)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [citaCreada, setCitaCreada] = useState<Cita | null>(null)

  const servicio = servicios.find((s) => s.id === servicioId)
  const profesional = profesionales.find((p) => p.id === profesionalId)

  // Carga inicial: fecha de hoy, usuario, servicios y profesionales; si viene ?servicio=ID lo preselecciona
  useEffect(() => {
    setHoy(hoyLocal())
    setFecha(hoyLocal())
    obtenerYo().then(setYo)
    Promise.all([api<Servicio[]>('/api/servicios'), api<Profesional[]>('/api/profesionales')])
      .then(([s, p]) => {
        setServicios(s)
        setProfesionales(p)
      })
      .catch((e) => setError(e.message))
    const preseleccionado = Number(new URLSearchParams(window.location.search).get('servicio'))
    if (preseleccionado > 0) {
      setServicioId(preseleccionado)
      setPaso(2)
    }
  }, [])

  // Consulta las horas libres cuando ya hay servicio, profesional y fecha
  useEffect(() => {
    if (!servicioId || !profesionalId || !fecha) return
    setCargandoHoras(true)
    setHora(null)
    api<Disponibilidad>(`/api/disponibilidad?profesional=${profesionalId}&servicio=${servicioId}&fecha=${fecha}`)
      .then(setDisp)
      .catch((e) => {
        setDisp(null)
        setError(e.message)
      })
      .finally(() => setCargandoHoras(false))
  }, [servicioId, profesionalId, fecha, recargar])

  async function confirmar() {
    if (!servicioId || !profesionalId || !hora) return
    setEnviando(true)
    setError('')
    try {
      const cita = await api<Cita>('/api/citas', {
        metodo: 'POST',
        body: { servicio_id: servicioId, profesional_id: profesionalId, inicio: hora.inicio },
      })
      setCitaCreada(cita)
    } catch (e) {
      const err = e as ErrorApi
      setError(err.message)
      // Si alguien tomó el turno justo antes (409), volvemos a mostrar las horas actualizadas
      if (err.status === 409) {
        setPaso(3)
        setRecargar((n) => n + 1)
      }
    } finally {
      setEnviando(false)
    }
  }

  // Pantalla de éxito
  if (citaCreada) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-emerald-200 bg-white p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</div>
        <h1 className="text-2xl font-bold">¡Cita agendada!</h1>
        <p className="mt-2 text-stone-600">
          {citaCreada.servicio} con {citaCreada.profesional}
          <br />
          <span className="capitalize">{formatoFecha(citaCreada.inicio)}</span> a las {formatoHora(citaCreada.inicio)}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/mis-citas" className="rounded-lg bg-marca-600 px-5 py-2.5 font-medium text-white hover:bg-marca-700">
            Ver mis citas
          </Link>
          <Link href="/" className="rounded-lg border border-stone-300 px-5 py-2.5 hover:bg-stone-100">
            Volver al inicio
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reservar cita</h1>

      {/* Indicador de pasos */}
      <ol className="flex flex-wrap gap-2">
        {PASOS.map((nombre, i) => {
          const n = i + 1
          const estado = n < paso ? 'bg-emerald-100 text-emerald-700' : n === paso ? 'bg-marca-600 text-white' : 'bg-stone-200 text-stone-500'
          return (
            <li key={nombre} className={`rounded-full px-3 py-1 text-sm ${estado}`}>
              {n < paso ? '✓' : n}. {nombre}
            </li>
          )
        })}
      </ol>

      {yo === null && (
        <p className="rounded-lg bg-marca-50 px-4 py-3 text-sm text-marca-700">
          Puedes elegir tu cita ahora; para confirmarla necesitas{' '}
          <Link href="/login?siguiente=/reservar" className="font-medium underline">iniciar sesión</Link>.
        </p>
      )}

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {/* Paso 1: servicio */}
          {paso === 1 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {servicios.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setServicioId(s.id); setPaso(2); setError('') }}
                  className={`rounded-xl border bg-white p-4 text-left transition hover:border-marca-500 ${servicioId === s.id ? 'border-marca-600 ring-2 ring-marca-100' : 'border-stone-200'}`}
                >
                  <p className="font-medium">{s.nombre}</p>
                  <p className="text-sm text-stone-500">{s.duracion_min} min · {formatoPrecio(s.precio)}</p>
                </button>
              ))}
            </div>
          )}

          {/* Paso 2: profesional */}
          {paso === 2 && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {profesionales.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => { setProfesionalId(p.id); setPaso(3); setError('') }}
                    className={`rounded-xl border bg-white p-4 text-left transition hover:border-marca-500 ${profesionalId === p.id ? 'border-marca-600 ring-2 ring-marca-100' : 'border-stone-200'}`}
                  >
                    <p className="font-medium">{p.nombre}</p>
                    <p className="text-sm text-stone-500">{p.especialidad ?? 'General'}</p>
                  </button>
                ))}
              </div>
              <button onClick={() => setPaso(1)} className="text-sm text-stone-600 underline">← Cambiar servicio</button>
            </div>
          )}

          {/* Paso 3: fecha y hora */}
          {paso === 3 && (
            <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Fecha</span>
                <input
                  type="date"
                  value={fecha}
                  min={hoy}
                  onChange={(e) => { setFecha(e.target.value); setError('') }}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 sm:w-auto"
                />
              </label>

              <div>
                <p className="mb-2 text-sm font-medium">Horas disponibles</p>
                {cargandoHoras ? (
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {Array.from({ length: 12 }).map((_, i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-stone-200" />)}
                  </div>
                ) : disp?.mensaje ? (
                  <p className="text-sm text-stone-500">{disp.mensaje}. Elige otra fecha.</p>
                ) : disp && disp.horas.length === 0 ? (
                  <p className="text-sm text-stone-500">No quedan horas libres ese día. Elige otra fecha.</p>
                ) : (
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {disp?.horas.map((h) => (
                      <button
                        key={h.inicio}
                        onClick={() => { setHora(h); setPaso(4); setError('') }}
                        className={`rounded-lg border py-2 text-sm transition ${hora?.inicio === h.inicio ? 'border-marca-600 bg-marca-600 text-white' : 'border-stone-300 hover:border-marca-500'}`}
                      >
                        {h.hora}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={() => setPaso(2)} className="text-sm text-stone-600 underline">← Cambiar profesional</button>
            </div>
          )}

          {/* Paso 4: confirmar */}
          {paso === 4 && servicio && profesional && hora && (
            <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
              <p className="text-stone-600">Revisa los datos y confirma tu cita.</p>
              {yo ? (
                <button
                  onClick={confirmar}
                  disabled={enviando}
                  className="w-full rounded-lg bg-marca-600 px-5 py-3 font-medium text-white hover:bg-marca-700 disabled:opacity-50"
                >
                  {enviando ? 'Agendando…' : `Confirmar cita · ${formatoPrecio(servicio.precio)}`}
                </button>
              ) : (
                <Link href="/login?siguiente=/reservar" className="block w-full rounded-lg bg-marca-600 px-5 py-3 text-center font-medium text-white">
                  Inicia sesión para confirmar
                </Link>
              )}
              <button onClick={() => setPaso(3)} className="text-sm text-stone-600 underline">← Cambiar hora</button>
            </div>
          )}
        </div>

        {/* Resumen (a la derecha en escritorio, abajo en móvil) */}
        <aside className="h-fit rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="mb-3 font-semibold">Tu cita</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-stone-500">Servicio</dt><dd className="text-right">{servicio?.nombre ?? '—'}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-stone-500">Profesional</dt><dd className="text-right">{profesional?.nombre ?? '—'}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-stone-500">Fecha</dt><dd className="text-right capitalize">{hora ? formatoFecha(hora.inicio) : '—'}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-stone-500">Hora</dt><dd className="text-right">{hora ? formatoHora(hora.inicio) : '—'}</dd></div>
            <div className="flex justify-between gap-4 border-t border-stone-200 pt-2 font-medium"><dt>Total</dt><dd>{servicio ? formatoPrecio(servicio.precio) : '—'}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  )
}