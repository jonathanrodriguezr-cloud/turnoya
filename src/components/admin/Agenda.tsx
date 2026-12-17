'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Trash2, UserX, X } from 'lucide-react'
import { api } from '@/lib/api'
import { formatoFecha, formatoHora, formatoPrecio, hoyLocal, sumarDias, ETIQUETA_ESTADO } from '@/lib/formato'
import type { Cita, EstadoCita, Profesional } from '@/lib/tipos'

export default function Agenda() {
  const [fecha, setFecha] = useState('')
  const [profesionales, setProfesionales] = useState<Profesional[]>([])
  const [citas, setCitas] = useState<Cita[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState<number | null>(null)

  // La fecha de hoy se lee en el navegador; los profesionales se cargan una sola vez
  useEffect(() => {
    setFecha(hoyLocal())
    api<Profesional[]>('/api/profesionales')
      .then(setProfesionales)
      .catch((e) => setError(e.message))
  }, [])

  const cargar = useCallback(async () => {
    if (!fecha) return
    setCargando(true)
    setError('')
    try {
      setCitas(await api<Cita[]>(`/api/citas?fecha=${fecha}`))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCargando(false)
    }
  }, [fecha])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function cambiarEstado(cita: Cita, estado: EstadoCita) {
    setOcupado(cita.id)
    setError('')
    try {
      await api(`/api/citas/${cita.id}`, { metodo: 'PATCH', body: { estado } })
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setOcupado(null)
    }
  }

  async function eliminar(cita: Cita) {
    if (!confirm(`¿Eliminar definitivamente la cita de ${cita.cliente ?? 'este cliente'}?`)) return
    setOcupado(cita.id)
    try {
      await api(`/api/citas/${cita.id}`, { metodo: 'DELETE' })
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setOcupado(null)
    }
  }

  const pendientes = citas.filter((c) => c.estado === 'pendiente').length
  const atendidas = citas.filter((c) => c.estado === 'atendida')
  const ingresos = atendidas.reduce((total, c) => total + c.precio, 0)

  const metricas = [
    { titulo: 'Citas del día', valor: citas.length },
    { titulo: 'Pendientes', valor: pendientes },
    { titulo: 'Atendidas', valor: atendidas.length },
    { titulo: 'Ingresos', valor: formatoPrecio(ingresos) },
  ]

  const botonIcono =
    'rounded-full border border-linea p-1.5 transition disabled:opacity-50'

  return (
    <div className="space-y-6">
      {/* Navegación por días */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl uppercase">
          {fecha ? <span className="capitalize">{formatoFecha(`${fecha}T12:00:00-05:00`)}</span> : 'Agenda'}
        </h2>
        <div className="flex items-center gap-2">
          <button onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior" className="rounded-full border border-linea p-2 hover:bg-white">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)}
            className="rounded-full border border-linea bg-white px-4 py-2 text-sm" />
          <button onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente" className="rounded-full border border-linea p-2 hover:bg-white">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button onClick={() => setFecha(hoyLocal())} className="rounded-full border-2 border-tinta px-4 py-1.5 font-display text-xs uppercase tracking-wide hover:bg-tinta hover:text-crema">
            Hoy
          </button>
        </div>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metricas.map((m) => (
          <div key={m.titulo} className="rounded-2xl border border-linea bg-white p-4">
            <p className="text-sm text-slate-500">{m.titulo}</p>
            <p className="mt-1 font-display text-3xl">{m.valor}</p>
          </div>
        ))}
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {/* Columnas por profesional */}
      {cargando ? (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-linea" />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {profesionales.map((p) => {
            const delProfesional = citas.filter((c) => c.profesional_id === p.id)
            return (
              <section key={p.id} className="rounded-2xl border border-linea bg-white">
                <header className="flex items-center justify-between border-b border-linea px-4 py-3">
                  <h3 className="font-display text-lg uppercase">{p.nombre}</h3>
                  <span className="rounded-full bg-crema px-2.5 py-0.5 text-xs text-slate-600">{delProfesional.length} citas</span>
                </header>

                <div className="space-y-3 p-3">
                  {delProfesional.length === 0 ? (
                    <p className="rounded-xl border-2 border-dashed border-linea py-6 text-center text-sm text-slate-400">Sin citas</p>
                  ) : (
                    delProfesional.map((c) => {
                      const estado = ETIQUETA_ESTADO[c.estado]
                      return (
                        <article key={c.id} className="rounded-xl border border-linea p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-display text-lg">{formatoHora(c.inicio)}–{formatoHora(c.fin)}</p>
                              <p className="text-sm">{c.cliente ?? 'Cliente'}</p>
                              <p className="text-xs text-slate-500">{c.servicio} · {formatoPrecio(c.precio)}</p>
                            </div>
                            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${estado.clases}`}>{estado.texto}</span>
                          </div>

                          <div className="mt-3 flex gap-1.5">
                            {c.estado === 'pendiente' && (
                              <>
                                <button disabled={ocupado === c.id} onClick={() => cambiarEstado(c, 'atendida')}
                                  aria-label="Marcar como atendida" title="Atendida"
                                  className={`${botonIcono} text-emerald-700 hover:bg-emerald-50`}>
                                  <Check size={16} aria-hidden="true" />
                                </button>
                                <button disabled={ocupado === c.id} onClick={() => cambiarEstado(c, 'no_asistio')}
                                  aria-label="Marcar como no asistió" title="No asistió"
                                  className={`${botonIcono} text-slate-600 hover:bg-slate-100`}>
                                  <UserX size={16} aria-hidden="true" />
                                </button>
                                <button disabled={ocupado === c.id} onClick={() => cambiarEstado(c, 'cancelada')}
                                  aria-label="Cancelar cita" title="Cancelar"
                                  className={`${botonIcono} text-slate-600 hover:bg-slate-100`}>
                                  <X size={16} aria-hidden="true" />
                                </button>
                              </>
                            )}
                            <button disabled={ocupado === c.id} onClick={() => eliminar(c)}
                              aria-label="Eliminar cita" title="Eliminar"
                              className={`${botonIcono} ml-auto text-red-600 hover:bg-red-50`}>
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          </div>
                        </article>
                      )
                    })
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}