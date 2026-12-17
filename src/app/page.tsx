'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { CalendarX, ChevronDown, Clock, Scissors, Zap } from 'lucide-react'
import { api } from '@/lib/api'
import { formatoPrecio, formatoFecha, hoyLocal, sumarDias } from '@/lib/formato'
import type { Negocio, Servicio, Profesional, Disponibilidad } from '@/lib/tipos'

type Proxima = {
  hora: string
  etiquetaDia: string
  enlace: string
  servicio: Servicio
  profesional: Profesional
}

// Busca la primera hora libre de los próximos 7 días, consultando a todos los profesionales en paralelo
async function buscarProximaHora(servicio: Servicio, profesionales: Profesional[]): Promise<Proxima | null> {
  const hoy = hoyLocal()
  for (let i = 0; i < 7; i++) {
    const fecha = sumarDias(hoy, i)
    const resultados = await Promise.all(
      profesionales.map(async (p) => {
        const d = await api<Disponibilidad>(
          `/api/disponibilidad?profesional=${p.id}&servicio=${servicio.id}&fecha=${fecha}`
        )
        return d.horas.length > 0 ? { ...d.horas[0], profesional: p } : null
      })
    )
    const libres = resultados.filter((r) => r !== null)
    if (libres.length > 0) {
      libres.sort((a, b) => a.inicio.localeCompare(b.inicio))
      const { inicio, hora, profesional } = libres[0]
      const etiquetaDia = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : formatoFecha(inicio)
      const enlace = `/reservar?servicio=${servicio.id}&profesional=${profesional.id}&fecha=${fecha}`
      return { hora, etiquetaDia, enlace, servicio, profesional }
    }
  }
  return null
}

const BENEFICIOS = [
  { icono: Zap, titulo: 'Un minuto y listo', texto: 'Reservas en 4 pasos, desde el celular o el computador.' },
  { icono: Clock, titulo: 'Horas reales', texto: 'Solo ves turnos libres. Cero cruces, cero esperas.' },
  { icono: CalendarX, titulo: 'Cancela sin enredos', texto: 'Hasta 2 horas antes, con un clic.' },
]

export default function Inicio() {
  const [negocio, setNegocio] = useState<Negocio | null>(null)
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [profesionales, setProfesionales] = useState<Profesional[]>([])
  const [proxima, setProxima] = useState<Proxima | null>(null)
  const [buscando, setBuscando] = useState(true)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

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
        // La tarjeta "próxima hora libre" usa el servicio principal (el primero que se creó)
        const principal = [...s].sort((a, b) => a.id - b.id)[0]
        if (principal && p.length > 0) {
          buscarProximaHora(principal, p)
            .then(setProxima)
            .catch(() => setProxima(null))
            .finally(() => setBuscando(false))
        } else {
          setBuscando(false)
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [])

  if (error) {
    return <p className="rounded-xl bg-red-50 p-4 text-red-700">No se pudo cargar la información: {error}</p>
  }

  const etiqueta = negocio?.etiqueta_profesional.toLowerCase() ?? 'profesional'
  const horario = negocio ? `${negocio.hora_apertura.slice(0, 5)} a ${negocio.hora_cierre.slice(0, 5)}` : ''

  return (
    <div className="space-y-16">
      {/* Portada */}
      <section className="grid items-center gap-8 md:grid-cols-5">
        <div className="md:col-span-3">
          <p className="mb-3 flex items-center gap-2 text-sm text-slate-600">
            <Clock size={16} aria-hidden="true" /> {negocio?.nombre ?? ' '} {horario && `· ${horario}`}
          </p>
          <h1 className="font-display text-5xl uppercase leading-[1.05] sm:text-6xl">
            Tu turno.
            <br />
            <span className="text-marca-500">Sin filas.</span>
            <br />
            Sin llamadas.
          </h1>
          <p className="mt-4 max-w-md text-slate-600">
            Elige el servicio, tu {etiqueta} y la hora que te sirve. Llega justo a tiempo y siéntate de una.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/reservar" className="rounded-full bg-marca-600 px-6 py-3 font-display uppercase tracking-wide text-white hover:bg-marca-700">
              Reservar cita
            </Link>
            <a href="#servicios" className="rounded-full border-2 border-tinta px-6 py-2.5 font-display uppercase tracking-wide hover:bg-tinta hover:text-crema">
              Ver servicios
            </a>
          </div>
        </div>

        {/* Próxima hora libre (calculada con la API de disponibilidad) */}
        <div className="rounded-2xl border-2 border-tinta bg-white p-6 md:col-span-2">
          <p className="font-display text-sm uppercase tracking-wide text-marca-600">Próxima hora libre</p>
          {buscando ? (
            <div className="mt-3 space-y-2">
              <div className="h-9 w-40 animate-pulse rounded bg-linea" />
              <div className="h-4 w-52 animate-pulse rounded bg-linea" />
            </div>
          ) : proxima ? (
            <>
              <p className="mt-2 font-display text-4xl uppercase">
                <span className="capitalize">{proxima.etiquetaDia}</span> · {proxima.hora}
              </p>
              <p className="mt-1 text-slate-600">
                {proxima.servicio.nombre} con {proxima.profesional.nombre}
              </p>
              <Link href={proxima.enlace} className="mt-5 block rounded-full bg-marca-600 py-3 text-center font-display uppercase tracking-wide text-white hover:bg-marca-700">
                Tomar esta hora
              </Link>
            </>
          ) : (
            <p className="mt-3 text-slate-600">No hay horas libres esta semana. Vuelve pronto.</p>
          )}
        </div>
      </section>

      {/* Beneficios */}
      <section className="rounded-3xl border border-linea bg-white px-6 py-10">
        <h2 className="mb-8 text-center font-display text-3xl uppercase">Por qué TurnoYa</h2>
        <div className="grid gap-8 sm:grid-cols-3">
          {BENEFICIOS.map(({ icono: Icono, titulo, texto }) => (
            <div key={titulo} className="text-center">
              <Icono size={30} className="mx-auto text-marca-500" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg uppercase">{titulo}</h3>
              <p className="mt-1 text-sm text-slate-600">{texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Servicios */}
      <section id="servicios" className="scroll-mt-24">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="font-display text-3xl uppercase">Servicios</h2>
          {!cargando && <span className="text-sm text-slate-500">{servicios.length} opciones</span>}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cargando
            ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-linea" />)
            : servicios.map((s) => (
                <div key={s.id} className="flex flex-col rounded-2xl border border-linea bg-white p-5 transition hover:border-tinta">
                  <Scissors size={22} className="text-slate-500" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-lg uppercase leading-tight">{s.nombre}</h3>
                  <p className="text-sm text-slate-500">{s.duracion_min} min</p>
                  <div className="mt-auto flex items-center justify-between pt-5">
                    <span className="font-display text-2xl">{formatoPrecio(s.precio)}</span>
                    <Link href={`/reservar?servicio=${s.id}`} className="rounded-full border-2 border-tinta px-4 py-1.5 font-display text-xs uppercase tracking-wide hover:bg-tinta hover:text-crema">
                      Reservar
                    </Link>
                  </div>
                </div>
              ))}
        </div>
      </section>

      {/* Equipo */}
      <section>
        <h2 className="mb-6 font-display text-3xl uppercase">Nuestro equipo</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cargando
            ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-linea" />)
            : profesionales.map((p) => (
                <div key={p.id} className="flex items-center gap-4 rounded-2xl border border-linea bg-white p-5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-tinta font-display text-lg uppercase text-crema">
                    {p.nombre.slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-display text-lg uppercase">{p.nombre}</p>
                    <p className="text-sm text-slate-500">{p.especialidad ?? 'General'}</p>
                  </div>
                </div>
              ))}
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="rounded-3xl bg-tinta px-6 py-10 text-crema sm:px-10">
        <h2 className="mb-8 font-display text-3xl uppercase">Cómo funciona</h2>
        <ol className="grid gap-8 sm:grid-cols-3">
          {['Elige el servicio', `Escoge tu ${etiqueta} y una hora libre`, 'Llega y siéntate. Así de simple.'].map((paso, i) => (
            <li key={paso}>
              <span className="font-display text-5xl text-marca-500">0{i + 1}</span>
              <p className="mt-2 text-slate-200">{paso}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Preguntas frecuentes (reflejan las reglas reales del sistema) */}
      <section id="faq" className="scroll-mt-24">
        <h2 className="mb-4 font-display text-3xl uppercase">Preguntas frecuentes</h2>
        <div className="divide-y divide-linea border-y border-linea">
          {[
            { p: '¿Puedo cancelar mi cita?', r: 'Sí, desde "Mis citas", hasta 2 horas antes de la hora reservada.' },
            { p: '¿Cuántas citas puedo tener al tiempo?', r: 'Hasta 2 citas pendientes. Cuando una se cumple o la cancelas, puedes agendar otra.' },
            { p: '¿Qué horario manejan?', r: horario ? `Atendemos de ${horario}.` : 'Consulta el horario en la parte superior.' },
            { p: '¿Cómo pago?', r: 'Pagas en el local después del servicio.' },
          ].map(({ p, r }) => (
            <details key={p} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                {p}
                <ChevronDown size={18} className="transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mt-2 text-slate-600">{r}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}