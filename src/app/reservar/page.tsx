'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Clock, Scissors, User } from 'lucide-react'
import { api, obtenerYo, ErrorApi } from '@/lib/api'
import { formatoPrecio, formatoFecha, formatoHora, hoyLocal } from '@/lib/formato'
import type { Servicio, Profesional, Disponibilidad, HoraLibre, Cita, Yo } from '@/lib/tipos'

const PASOS = ['Servicio', 'Profesional', 'Fecha y hora', 'Confirmar']

const botonPrincipal =
  'w-full rounded-full bg-marca-600 px-5 py-3 text-center font-display uppercase tracking-wide text-white transition hover:bg-marca-700 disabled:opacity-50'

function BotonVolver({ texto, onClick }: { texto: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1 text-sm text-slate-600 hover:text-tinta">
      <ArrowLeft size={16} aria-hidden="true" /> {texto}
    </button>
  )
}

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

  // Carga inicial. Acepta ?servicio=ID&profesional=ID&fecha=AAAA-MM-DD para saltar pasos
  useEffect(() => {
    const hoyActual = hoyLocal()
    const params = new URLSearchParams(window.location.search)
    const fechaUrl = params.get('fecha') ?? ''
    const fechaValida = /^\d{4}-\d{2}-\d{2}$/.test(fechaUrl) && fechaUrl >= hoyActual
    setHoy(hoyActual)
    setFecha(fechaValida ? fechaUrl : hoyActual)

    const servicioUrl = Number(params.get('servicio'))
    const profesionalUrl = Number(params.get('profesional'))
    if (servicioUrl > 0) {
      setServicioId(servicioUrl)
      if (profesionalUrl > 0) {
        setProfesionalId(profesionalUrl)
        setPaso(3)
      } else {
        setPaso(2)
      }
    }

    obtenerYo().then(setYo)
    Promise.all([api<Servicio[]>('/api/servicios'), api<Profesional[]>('/api/profesionales')])
      .then(([s, p]) => {
        setServicios(s)
        setProfesionales(p)
      })
      .catch((e) => setError(e.message))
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
      <div className="mx-auto max-w-md rounded-2xl border-2 border-tinta bg-white p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-marca-600 text-white">
          <Check size={32} aria-hidden="true" />
        </div>
        <h1 className="font-display text-4xl uppercase">¡Listo!</h1>
        <p className="mt-1 font-display text-xl uppercase text-marca-600">Tu turno está apartado</p>
        <p className="mt-4 text-slate-600">
          {citaCreada.servicio} con {citaCreada.profesional}
          <br />
          <span className="capitalize">{formatoFecha(citaCreada.inicio)}</span> a las {formatoHora(citaCreada.inicio)}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Link href="/mis-citas" className={botonPrincipal}>Ver mis citas</Link>
          <Link href="/" className="rounded-full border-2 border-tinta px-5 py-2.5 font-display uppercase tracking-wide hover:bg-tinta hover:text-crema">
            Volver al inicio
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <h1 className="font-display text-4xl uppercase">Reserva tu turno</h1>

      {/* Indicador de pasos */}
      <ol className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {PASOS.map((nombre, i) => {
          const n = i + 1
          const hecho = n < paso
          const actual = n === paso
          return (
            <li key={nombre} className="flex items-center gap-2">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full font-display text-sm ${
                hecho ? 'bg-tinta text-crema' : actual ? 'bg-marca-600 text-white' : 'border-2 border-linea text-slate-400'
              }`}>
                {hecho ? <Check size={16} aria-hidden="true" /> : n}
              </span>
              <span className={`font-display text-sm uppercase tracking-wide ${actual ? 'text-tinta' : 'text-slate-400'}`}>
                {nombre}
              </span>
            </li>
          )
        })}
      </ol>

      {yo === null && (
        <p className="rounded-xl border border-marca-100 bg-marca-50 px-4 py-3 text-sm text-marca-700">
          Puedes elegir tu cita ahora; para confirmarla necesitas{' '}
          <Link href="/login?siguiente=/reservar" className="font-medium underline">iniciar sesión</Link>.
        </p>
      )}

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {/* Paso 1: servicio */}
          {paso === 1 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {servicios.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setServicioId(s.id); setPaso(2); setError('') }}
                  className={`rounded-2xl border-2 bg-white p-5 text-left transition hover:border-tinta ${servicioId === s.id ? 'border-marca-600' : 'border-linea'}`}
                >
                  <Scissors size={20} className="text-slate-500" aria-hidden="true" />
                  <p className="mt-2 font-display text-lg uppercase">{s.nombre}</p>
                  <p className="text-sm text-slate-500">{s.duracion_min} min · {formatoPrecio(s.precio)}</p>
                </button>
              ))}
            </div>
          )}

          {/* Paso 2: profesional */}
          {paso === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {profesionales.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => { setProfesionalId(p.id); setPaso(3); setError('') }}
                    className={`flex items-center gap-4 rounded-2xl border-2 bg-white p-4 text-left transition hover:border-tinta ${profesionalId === p.id ? 'border-marca-600' : 'border-linea'}`}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-tinta font-display uppercase text-crema">
                      {p.nombre.slice(0, 2)}
                    </span>
                    <span>
                      <span className="block font-display text-lg uppercase">{p.nombre}</span>
                      <span className="block text-sm text-slate-500">{p.especialidad ?? 'General'}</span>
                    </span>
                  </button>
                ))}
              </div>
              <BotonVolver texto="Cambiar servicio" onClick={() => setPaso(1)} />
            </div>
          )}

          {/* Paso 3: fecha y hora */}
          {paso === 3 && (
            <div className="space-y-5 rounded-2xl border border-linea bg-white p-6">
              <label className="block">
                <span className="mb-2 block font-display text-sm uppercase tracking-wide">Fecha</span>
                <input
                  type="date"
                  value={fecha}
                  min={hoy}
                  onChange={(e) => { setFecha(e.target.value); setError('') }}
                  className="w-full rounded-full border border-linea px-4 py-2.5 sm:w-auto"
                />
              </label>

              <div>
                <p className="mb-3 font-display text-sm uppercase tracking-wide">Horas disponibles</p>
                {cargandoHoras ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-10 animate-pulse rounded-full bg-linea" />)}
                  </div>
                ) : disp?.mensaje ? (
                  <p className="text-sm text-slate-500">{disp.mensaje}. Elige otra fecha.</p>
                ) : disp && disp.horas.length === 0 ? (
                  <p className="text-sm text-slate-500">No quedan horas libres ese día. Elige otra fecha.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {disp?.horas.map((h) => (
                      <button
                        key={h.inicio}
                        onClick={() => { setHora(h); setPaso(4); setError('') }}
                        className={`rounded-full border-2 py-2 font-display text-sm transition ${hora?.inicio === h.inicio ? 'border-marca-600 bg-marca-600 text-white' : 'border-linea hover:border-tinta'}`}
                      >
                        {h.hora}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <BotonVolver texto="Cambiar profesional" onClick={() => setPaso(2)} />
            </div>
          )}

          {/* Paso 4: confirmar */}
          {paso === 4 && servicio && profesional && hora && (
            <div className="space-y-4 rounded-2xl border border-linea bg-white p-6">
              <p className="font-display text-2xl uppercase">¿Todo bien?</p>
              <p className="text-slate-600">Revisa el resumen y confirma tu turno.</p>
              {yo ? (
                <button onClick={confirmar} disabled={enviando} className={botonPrincipal}>
                  {enviando ? 'Apartando tu turno…' : `Confirmar · ${formatoPrecio(servicio.precio)}`}
                </button>
              ) : (
                <Link href="/login?siguiente=/reservar" className={`block ${botonPrincipal}`}>
                  Inicia sesión para confirmar
                </Link>
              )}
              <BotonVolver texto="Cambiar hora" onClick={() => setPaso(3)} />
            </div>
          )}
        </div>

        {/* Resumen tipo "ticket" */}
        <aside className="h-fit rounded-2xl border-2 border-tinta bg-white">
          <h2 className="rounded-t-xl bg-tinta px-5 py-3 font-display uppercase tracking-wide text-crema">Tu cita</h2>
          <dl className="space-y-3 p-5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-1.5 text-slate-500"><Scissors size={15} aria-hidden="true" /> Servicio</dt>
              <dd className="text-right font-medium">{servicio?.nombre ?? '—'}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-1.5 text-slate-500"><User size={15} aria-hidden="true" /> Profesional</dt>
              <dd className="text-right font-medium">{profesional?.nombre ?? '—'}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-1.5 text-slate-500"><Clock size={15} aria-hidden="true" /> Cuándo</dt>
              <dd className="text-right font-medium capitalize">
                {hora ? `${formatoFecha(hora.inicio)}, ${formatoHora(hora.inicio)}` : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t-2 border-dashed border-linea pt-3">
              <dt className="font-display uppercase">Total</dt>
              <dd className="font-display text-2xl">{servicio ? formatoPrecio(servicio.precio) : '—'}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  )
}