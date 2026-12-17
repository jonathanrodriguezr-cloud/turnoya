export type Rol = 'cliente' | 'admin'

export type Yo = { id: string; email: string; nombre: string; rol: Rol }

export type Servicio = {
  id: number
  nombre: string
  duracion_min: number
  precio: number
  activo: boolean
}

export type Profesional = {
  id: number
  nombre: string
  especialidad: string | null
  telefono: string | null
  email: string | null
  activo: boolean
}

export type Negocio = {
  nombre: string
  tipo: string
  etiqueta_profesional: string
  hora_apertura: string
  hora_cierre: string
}

export type EstadoCita = 'pendiente' | 'atendida' | 'cancelada' | 'no_asistio'

export type Cita = {
  id: number
  cliente_id: string
  servicio_id: number
  profesional_id: number
  inicio: string
  fin: string
  estado: EstadoCita
  notas: string | null
  servicio: string
  precio: number
  profesional: string
  cliente: string | null
}

export type HoraLibre = { inicio: string; hora: string }

export type Disponibilidad = {
  fecha: string
  horas: HoraLibre[]
  mensaje?: string
}