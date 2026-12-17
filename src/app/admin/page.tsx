'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { obtenerYo } from '@/lib/api'
import type { Yo } from '@/lib/tipos'
import Agenda from '@/components/admin/Agenda'
import GestionServicios from '@/components/admin/GestionServicios'

const PESTANAS = [
  { id: 'agenda', texto: 'Agenda' },
  { id: 'servicios', texto: 'Servicios' },
] as const

type Pestana = (typeof PESTANAS)[number]['id']

export default function Admin() {
  const [yo, setYo] = useState<Yo | null | undefined>(undefined) // undefined = cargando
  const [pestana, setPestana] = useState<Pestana>('agenda')

  useEffect(() => {
    obtenerYo().then(setYo)
  }, [])

  if (yo === undefined) {
    return <div className="h-40 animate-pulse rounded-xl bg-stone-200" />
  }

  if (yo === null) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold">Inicia sesión como administrador</h1>
        <Link href="/login?siguiente=/admin" className="mt-4 inline-block rounded-lg bg-marca-600 px-5 py-2.5 font-medium text-white">
          Iniciar sesión
        </Link>
      </div>
    )
  }

  if (yo.rol !== 'admin') {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold">Acceso restringido</h1>
        <p className="mt-2 text-stone-600">Esta sección es solo para administradores.</p>
        <Link href="/" className="mt-4 inline-block text-marca-700 underline">Volver al inicio</Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Panel de administración</h1>
        <p className="text-stone-500">Hola, {yo.nombre}</p>
      </div>

      <div className="flex gap-1 border-b border-stone-200">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            onClick={() => setPestana(p.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
              pestana === p.id ? 'border-marca-600 text-marca-700' : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            {p.texto}
          </button>
        ))}
      </div>

      {pestana === 'agenda' ? <Agenda /> : <GestionServicios />}
    </div>
  )
}