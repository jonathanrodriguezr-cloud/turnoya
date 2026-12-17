'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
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
    { href: '/reservar', texto: 'Reservar', visible: true },
    { href: '/mis-citas', texto: 'Mis citas', visible: !!yo },
    { href: '/admin', texto: 'Admin', visible: yo?.rol === 'admin' },
  ].filter((e) => e.visible)

  const claseEnlace = (href: string) =>
    `rounded-lg px-3 py-2 text-sm transition ${
      ruta === href ? 'bg-marca-50 font-medium text-marca-700' : 'text-stone-600 hover:bg-stone-100'
    }`

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-marca-600 text-white">✂</span>
          TurnoYa
        </Link>

        {/* Escritorio y tablet */}
        <div className="hidden items-center gap-1 md:flex">
          {enlaces.map((e) => (
            <Link key={e.href} href={e.href} className={claseEnlace(e.href)}>
              {e.texto}
            </Link>
          ))}
          {yo ? (
            <>
              <span className="ml-3 text-sm text-stone-500">{yo.nombre}</span>
              <button onClick={salir} className="ml-2 rounded-lg border border-stone-300 px-3 py-2 text-sm hover:bg-stone-100">
                Salir
              </button>
            </>
          ) : (
            <Link href="/login" className="ml-2 rounded-lg bg-marca-600 px-4 py-2 text-sm font-medium text-white hover:bg-marca-700">
              Ingresar
            </Link>
          )}
        </div>

        {/* Botón de menú en móvil */}
        <button
          className="rounded-lg p-2 text-stone-700 hover:bg-stone-100 md:hidden"
          aria-label="Abrir menú"
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {abierto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>

      {/* Menú desplegable en móvil */}
      {abierto && (
        <div className="border-t border-stone-200 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {enlaces.map((e) => (
              <Link key={e.href} href={e.href} className={claseEnlace(e.href)}>
                {e.texto}
              </Link>
            ))}
            {yo ? (
              <button onClick={salir} className="mt-2 rounded-lg border border-stone-300 px-3 py-2 text-left text-sm">
                Salir ({yo.nombre})
              </button>
            ) : (
              <Link href="/login" className="mt-2 rounded-lg bg-marca-600 px-3 py-2 text-center text-sm font-medium text-white">
                Ingresar
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}