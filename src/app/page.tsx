'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { formatoPrecio } from '@/lib/formato'
import type { Negocio, Servicio, Profesional } from '@/lib/tipos'

function iniciales(nombre: string) {
  return nombre.slice(0, 2).toUpperCase()
}

export default function Inicio() {
  const [negocio, setNegocio] = useState<Negocio | null>(null)
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [profesionales, setProfesionales] = useState<Profesional[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  // Carga los tres recursos en paralelo desde la API
  useEffect(() => {
    Promise.all([
      api<Negocio>('/api/negocio'),
      api<Servicio[]>('/api/servicios'),
      api<Profesional[]>('/api/profesionales'),
    ])
      .then(([n, s, p]) => {
        setNegocio(n)
        setServicios(s)
        setProfesionales(p)
      })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [])

  if (error) {
    return <p className="rounded-xl bg-red-50 p-4 text-red-700">No se pudo cargar la información: {error}</p>
  }

  return (
    <div className="space-y-12">
      {/* Portada */}
      <section className="rounded-2xl bg-marca-50 px-6 py-10 sm:px-10 sm:py-14">
        <p className="mb-2 text-sm text-marca-700">
          {negocio
            ? `${negocio.nombre} · ${negocio.hora_apertura.slice(0, 5)} a ${negocio.hora_cierre.slice(0, 5)}`
            : ' '}
        </p>
        <h1 className="max-w-xl text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
          Tu turno, sin filas ni llamadas
        </h1>
        <p className="mt-3 max-w-lg text-stone-600">
          Elige el servicio, la persona que te atiende y la hora que te sirve. Te tomará menos de un minuto.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/reservar" className="rounded-lg bg-marca-600 px-5 py-3 font-medium text-white hover:bg-marca-700">
            Reservar cita
          </Link>
          <a href="#servicios" className="rounded-lg border border-marca-600 px-5 py-3 font-medium text-marca-700 hover:bg-marca-100">
            Ver servicios
          </a>
        </div>
      </section>

      {/* Servicios */}
      <section id="servicios">
        <h2 className="mb-4 text-xl font-semibold">Servicios</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cargando
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-xl bg-stone-200" />
              ))
            : servicios.map((s) => (
                <Link
                  key={s.id}
                  href={`/reservar?servicio=${s.id}`}
                  className="group rounded-xl border border-stone-200 bg-white p-5 transition hover:border-marca-500"
                >
                  <h3 className="font-medium group-hover:text-marca-700">{s.nombre}</h3>
                  <p className="mt-1 text-sm text-stone-500">{s.duracion_min} min</p>
                  <p className="mt-4 text-lg font-semibold text-marca-700">{formatoPrecio(s.precio)}</p>
                </Link>
              ))}
        </div>
      </section>

      {/* Equipo */}
      <section>
        <h2 className="mb-4 text-xl font-semibold">Nuestro equipo</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cargando
            ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-stone-200" />
              ))
            : profesionales.map((p) => (
                <div key={p.id} className="flex items-center gap-4 rounded-xl border border-stone-200 bg-white p-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-marca-100 font-semibold text-marca-700">
                    {iniciales(p.nombre)}
                  </div>
                  <div>
                    <p className="font-medium">{p.nombre}</p>
                    <p className="text-sm text-stone-500">
                      {negocio?.etiqueta_profesional} · {p.especialidad ?? 'General'}
                    </p>
                  </div>
                </div>
              ))}
        </div>
      </section>
    </div>
  )
}