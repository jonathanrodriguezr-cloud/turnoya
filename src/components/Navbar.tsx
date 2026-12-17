'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { LogOut, Menu, Scissors, User, X } from 'lucide-react'
import { obtenerYo } from '@/lib/api'
import { backend } from '@/lib/backend'
import type { Yo } from '@/lib/tipos'

export default function Navbar() {
  const ruta = usePathname()
  const router = useRouter()
  const [yo, setYo] = useState<Yo | null>(null)
  const [abierto, setAbierto] = useState(false)

  // Cada vez que cambia la página, se revisa quién está conectado y se cierra el menú móvil
  useEffect(() => {
    obtenerYo().then(setYo)
    setAbierto(false)
  }, [ruta])

  async function salir() {
    await backend().auth.signOut()
    setYo(null)
    router.push('/')
  }

  const enlaces = [
    { href: '/', texto: 'Inicio', visible: true },
    { href: '/mis-citas', texto: 'Mis citas', visible: !!yo },
    { href: '/admin', texto: 'Admin', visible: yo?.rol === 'admin' },
  ].filter((e) => e.visible)

  const claseEnlace = (href: string) =>
    `font-display text-sm uppercase tracking-wide transition ${
      ruta === href ? 'text-marca-600' : 'text-tinta hover:text-marca-600'
    }`

  const botonReservar =
    'rounded-full bg-marca-600 px-5 py-2 font-display text-sm uppercase tracking-wide text-white transition hover:bg-marca-700'

  return (
    <header className="sticky top-0 z-20 border-b border-linea bg-crema">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2" aria-label="TurnoYa, ir al inicio">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-marca-600 text-white">
            <Scissors size={18} aria-hidden="true" />
          </span>
          <span className="font-display text-xl uppercase tracking-wide">TurnoYa</span>
        </Link>

        {/* Escritorio y tablet */}
        <div className="hidden items-center gap-6 md:flex">
          {enlaces.map((e) => (
            <Link key={e.href} href={e.href} className={claseEnlace(e.href)}>
              {e.texto}
            </Link>
          ))}
          {yo ? (
            <div className="flex items-center gap-3 border-l border-linea pl-6">
              <span className="flex items-center gap-1.5 text-sm text-slate-600">
                <User size={16} aria-hidden="true" />
                {yo.nombre}
              </span>
              <button onClick={salir} aria-label="Cerrar sesión" title="Cerrar sesión"
                className="rounded-full p-2 text-slate-600 transition hover:bg-linea hover:text-tinta">
                <LogOut size={16} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link href="/login" className={claseEnlace('/login')}>
              Ingresar
            </Link>
          )}
          <Link href="/reservar" className={botonReservar}>
            Reservar
          </Link>
        </div>

        {/* Botón de menú en móvil */}
        <button
          className="rounded-full p-2 text-tinta transition hover:bg-linea md:hidden"
          aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
        >
          {abierto ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </nav>

      {/* Menú desplegable en móvil */}
      {abierto && (
        <div className="border-t border-linea px-4 py-4 md:hidden">
          <div className="flex flex-col gap-4">
            {enlaces.map((e) => (
              <Link key={e.href} href={e.href} className={claseEnlace(e.href)}>
                {e.texto}
              </Link>
            ))}
            {yo ? (
              <button onClick={salir} className="flex items-center gap-2 text-left text-sm text-slate-600">
                <LogOut size={16} aria-hidden="true" /> Salir ({yo.nombre})
              </button>
            ) : (
              <Link href="/login" className={claseEnlace('/login')}>
                Ingresar
              </Link>
            )}
            <Link href="/reservar" className={`${botonReservar} text-center`}>
              Reservar
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}