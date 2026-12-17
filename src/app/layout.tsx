import type { Metadata } from 'next'
import Link from 'next/link'
import { Geist, Oswald } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/Navbar'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const oswald = Oswald({ variable: '--font-oswald', subsets: ['latin'], weight: ['500', '600'] })

export const metadata: Metadata = {
  title: 'TurnoYa · Reserva tu cita',
  description: 'Agenda tu cita en línea: elige servicio, profesional y hora en segundos.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} ${oswald.variable} flex min-h-screen flex-col`}>
        {/* Barra de anuncio */}
        <div className="bg-tinta px-4 py-2 text-center font-display text-xs uppercase tracking-widest text-crema">
          Reserva en línea · Sin filas · Sin llamadas
        </div>

        <Navbar />

        <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12">{children}</div>

        {/* Pie de página */}
        <footer className="bg-tinta text-crema">
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 px-4 py-10 sm:grid-cols-4">
            <div className="col-span-2 sm:col-span-1">
              <p className="font-display text-xl uppercase">TurnoYa</p>
              <p className="mt-2 text-sm text-slate-300">Tu turno, sin filas ni llamadas.</p>
            </div>
            <div>
              <p className="mb-3 font-display text-sm uppercase tracking-wide text-marca-500">Explora</p>
              <ul className="space-y-2 text-sm text-slate-300">
                <li><Link href="/" className="hover:text-white">Inicio</Link></li>
                <li><Link href="/reservar" className="hover:text-white">Reservar</Link></li>
                <li><Link href="/mis-citas" className="hover:text-white">Mis citas</Link></li>
              </ul>
            </div>
            <div>
              <p className="mb-3 font-display text-sm uppercase tracking-wide text-marca-500">Ayuda</p>
              <ul className="space-y-2 text-sm text-slate-300">
                <li><Link href="/#faq" className="hover:text-white">Preguntas frecuentes</Link></li>
                <li><Link href="/login" className="hover:text-white">Mi cuenta</Link></li>
              </ul>
            </div>
            <div>
              <p className="mb-3 font-display text-sm uppercase tracking-wide text-marca-500">Proyecto</p>
              <p className="text-sm text-slate-300">Ingeniería Web · CUN</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}