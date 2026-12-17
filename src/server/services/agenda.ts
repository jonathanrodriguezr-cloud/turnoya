export type Intervalo = { inicio: Date; fin: Date }

export function sumarMinutos(fecha: Date, minutos: number) {
  return new Date(fecha.getTime() + minutos * 60_000)
}

// Dos citas se cruzan si una empieza antes de que la otra termine, y viceversa.
// Citas consecutivas (10:00-10:45 y 10:45-11:30) NO se cruzan.
export function seCruzan(a: Intervalo, b: Intervalo) {
  return a.inicio < b.fin && a.fin > b.inicio
}

export function calcularDisponibilidad(p: {
  apertura: Date
  cierre: Date
  ocupadas: Intervalo[]
  duracionMin: number
  pasoMin?: number
  ahora?: Date
}): Date[] {
  const paso = p.pasoMin ?? 15
  const ahora = p.ahora ?? new Date()
  const libres: Date[] = []

  for (
    let inicio = p.apertura;
    sumarMinutos(inicio, p.duracionMin) <= p.cierre;
    inicio = sumarMinutos(inicio, paso)
  ) {
    if (inicio <= ahora) continue // no se ofrecen horas pasadas
    const candidato = { inicio, fin: sumarMinutos(inicio, p.duracionMin) }
    if (p.ocupadas.some((o) => seCruzan(candidato, o))) continue
    libres.push(inicio)
  }
  return libres
}