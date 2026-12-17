import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/Navbar'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'TurnoYa · Reserva tu cita',
  description: 'Agenda tu cita en línea: elige servicio, profesional y hora en segundos.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} flex min-h-screen flex-col`}>
        <Navbar />
        <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">{children}</div>
        <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-500">
          TurnoYa · Proyecto de Ingeniería Web · CUN
        </footer>
      </body>
    </html>
  )
}