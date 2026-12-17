const ZONA = 'America/Bogota'

export function formatoPrecio(valor: number) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor)
}

export function formatoFecha(iso: string) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: ZONA,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(iso))
}

export function formatoHora(iso: string) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: ZONA,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso))
}

// Fecha de hoy (AAAA-MM-DD) en hora de Colombia, para los selectores de fecha
export function hoyLocal() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export const ETIQUETA_ESTADO: Record<string, { texto: string; clases: string }> = {
  pendiente: { texto: 'Pendiente', clases: 'bg-marca-100 text-marca-700' },
  atendida: { texto: 'Atendida', clases: 'bg-emerald-100 text-emerald-700' },
  cancelada: { texto: 'Cancelada', clases: 'bg-stone-200 text-stone-600' },
  no_asistio: { texto: 'No asistió', clases: 'bg-red-100 text-red-700' },
}

// Suma días a una fecha AAAA-MM-DD (por ejemplo, para "mañana")
export function sumarDias(fecha: string, dias: number) {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}