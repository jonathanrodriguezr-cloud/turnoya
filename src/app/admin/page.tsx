'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { CalendarDays, Scissors, Users } from 'lucide-react'
import { obtenerYo } from '@/lib/api'
import type { Yo } from '@/lib/tipos'
import Agenda from '@/components/admin/Agenda'
import GestionServicios from '@/components/admin/GestionServicios'
import GestionProfesionales from '@/components/admin/GestionProfesionales'

const PESTANAS = [
  { id: 'agenda', texto: 'Agenda', icono: CalendarDays },
  { id: 'servicios', texto: 'Servicios', icono: Scissors },
  { id: 'profesionales', texto: 'Profesionales', icono: Users },
] as const

type Pestana = (typeof PESTANAS)[number]['id']

export default function Admin() {
  const [yo, setYo] = useState<Yo | null | undefined>(undefined)
  const [pestana, setPestana] = useState<Pestana>('agenda')

  useEffect(() => {
    obtenerYo().then(setYo)
  }, [])

  if (yo === undefined) {
    return <div className="h-48 animate-pulse rounded-2xl bg-linea" />
  }

  if (yo === null) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border-2 border-tinta bg-white p-8 text-center">
        <h1 className="font-display text-3xl uppercase">Zona de administración</h1>
        <p className="mt-2 text-slate-600">Inicia sesión con una cuenta de administrador.</p>
        <Link href="/login?siguiente=/admin" className="mt-5 inline-block rounded-full bg-marca-600 px-6 py-3 font-display uppercase tracking-wide text-white hover:bg-marca-700">
          Iniciar sesión
        </Link>
      </div>
    )
  }

  if (yo.rol !== 'admin') {
    return (
      <div className="mx-auto max-w-md rounded-2xl border-2 border-red-300 bg-white p-8 text-center">
        <h1 className="font-display text-3xl uppercase">Acceso restringido</h1>
        <p className="mt-2 text-slate-600">Esta sección es solo para administradores.</p>
        <Link href="/" className="mt-4 inline-block font-display uppercase text-marca-600 underline">Volver al inicio</Link>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-slate-500">Hola, {yo.nombre}</p>
        <h1 className="font-display text-4xl uppercase">Panel de administración</h1>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-linea">
        {PESTANAS.map(({ id, texto, icono: Icono }) => (
          <button
            key={id}
            onClick={() => setPestana(id)}
            className={`-mb-px flex items-center gap-2 border-b-[3px] px-4 py-3 font-display text-sm uppercase tracking-wide transition ${
              pestana === id ? 'border-marca-600 text-tinta' : 'border-transparent text-slate-500 hover:text-tinta'
            }`}
          >
            <Icono size={16} aria-hidden="true" /> {texto}
          </button>
        ))}
      </div>

      {pestana === 'agenda' && <Agenda />}
      {pestana === 'servicios' && <GestionServicios />}
      {pestana === 'profesionales' && <GestionProfesionales />}
    </div>
  )
}