'use client'

import { useCallback, useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { formatoHora, formatoPrecio, hoyLocal, ETIQUETA_ESTADO } from '@/lib/formato'
import type { Cita, EstadoCita } from '@/lib/tipos'

export default function Agenda() {
  const [fecha, setFecha] = useState('')
  const [citas, setCitas] = useState<Cita[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState<number | null>(null)

  // La fecha de hoy se lee en el navegador, no durante la compilación
  useEffect(() => {
    setFecha(hoyLocal())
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
    { titulo: 'Ingresos (atendidas)', valor: formatoPrecio(ingresos) },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Agenda del día</h2>
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metricas.map((m) => (
          <div key={m.titulo} className="rounded-xl bg-stone-100 p-4">
            <p className="text-sm text-stone-500">{m.titulo}</p>
            <p className="mt-1 text-2xl font-semibold">{m.valor}</p>
          </div>
        ))}
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {cargando ? (
        <div className="h-32 animate-pulse rounded-xl bg-stone-200" />
      ) : citas.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-stone-500">
          No hay citas para esta fecha.
        </p>
      ) : (
        <ul className="space-y-3">
          {citas.map((c) => {
            const estado = ETIQUETA_ESTADO[c.estado]
            return (
              <li key={c.id} className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="font-medium">
                    {formatoHora(c.inicio)}–{formatoHora(c.fin)} · {c.profesional}
                  </p>
                  <p className="text-sm text-stone-500">
                    {c.cliente ?? 'Cliente'} · {c.servicio} · {formatoPrecio(c.precio)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${estado.clases}`}>{estado.texto}</span>
                  {c.estado === 'pendiente' && (
                    <>
                      <button disabled={ocupado === c.id} onClick={() => cambiarEstado(c, 'atendida')}
                        className="rounded-lg border border-emerald-300 px-3 py-1.5 text-sm text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
                        Atendida
                      </button>
                      <button disabled={ocupado === c.id} onClick={() => cambiarEstado(c, 'no_asistio')}
                        className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100 disabled:opacity-50">
                        No asistió
                      </button>
                      <button disabled={ocupado === c.id} onClick={() => cambiarEstado(c, 'cancelada')}
                        className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100 disabled:opacity-50">
                        Cancelar
                      </button>
                    </>
                  )}
                  <button disabled={ocupado === c.id} onClick={() => eliminar(c)} aria-label="Eliminar cita"
                    className="rounded-lg px-2 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">
                    Eliminar
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}