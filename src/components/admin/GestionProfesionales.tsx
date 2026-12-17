'use client'

import { useEffect, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import type { Profesional } from '@/lib/tipos'

type Formulario = { nombre: string; especialidad: string; telefono: string; email: string }
type Errores = Partial<Record<keyof Formulario, string>>

const VACIO: Formulario = { nombre: '', especialidad: '', telefono: '', email: '' }

// Validación en el cliente (las mismas reglas que valida el backend con Zod)
function validar(f: Formulario): Errores {
  const errores: Errores = {}
  if (f.nombre.trim().length < 3) errores.nombre = 'Mínimo 3 caracteres'
  if (f.especialidad.trim().length > 120) errores.especialidad = 'Máximo 120 caracteres'
  if (f.telefono.trim() && !/^[0-9+\s-]{7,20}$/.test(f.telefono.trim())) errores.telefono = 'Teléfono inválido'
  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) errores.email = 'Correo inválido'
  return errores
}

// Los campos opcionales vacíos se envían como null
const opcional = (v: string) => (v.trim() ? v.trim() : null)

export default function GestionProfesionales() {
  const [profesionales, setProfesionales] = useState<Profesional[]>([])
  const [form, setForm] = useState<Formulario>(VACIO)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [errores, setErrores] = useState<Errores>({})
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function cargar() {
    try {
      setProfesionales(await api<Profesional[]>('/api/profesionales'))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  function editar(p: Profesional) {
    setEditandoId(p.id)
    setForm({
      nombre: p.nombre,
      especialidad: p.especialidad ?? '',
      telefono: p.telefono ?? '',
      email: p.email ?? '',
    })
    setErrores({})
    setError('')
    setMensaje('')
  }

  function limpiar() {
    setEditandoId(null)
    setForm(VACIO)
    setErrores({})
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setMensaje('')
    const nuevosErrores = validar(form)
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    setGuardando(true)
    const body = {
      nombre: form.nombre.trim(),
      especialidad: opcional(form.especialidad),
      telefono: opcional(form.telefono),
      email: opcional(form.email),
    }
    try {
      if (editandoId) {
        await api(`/api/profesionales/${editandoId}`, { metodo: 'PUT', body })
        setMensaje('Profesional actualizado')
      } else {
        await api('/api/profesionales', { metodo: 'POST', body })
        setMensaje('Profesional creado')
      }
      limpiar()
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(p: Profesional) {
    if (!confirm(`¿Eliminar a ${p.nombre}?`)) return
    setError('')
    setMensaje('')
    try {
      await api(`/api/profesionales/${p.id}`, { metodo: 'DELETE' })
      setMensaje('Profesional eliminado')
      if (editandoId === p.id) limpiar()
      await cargar()
    } catch (e) {
      setError((e as Error).message) // por ejemplo, si tiene citas pendientes
    }
  }

  const campos: { clave: keyof Formulario; etiqueta: string; placeholder: string; tipo?: string }[] = [
    { clave: 'nombre', etiqueta: 'Nombre', placeholder: 'Laura' },
    { clave: 'especialidad', etiqueta: 'Especialidad (opcional)', placeholder: 'Color y tintes' },
    { clave: 'telefono', etiqueta: 'Teléfono (opcional)', placeholder: '300 123 4567', tipo: 'tel' },
    { clave: 'email', etiqueta: 'Correo (opcional)', placeholder: 'laura@correo.com', tipo: 'email' },
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Formulario de registro / edición */}
      <form onSubmit={guardar} noValidate className="h-fit space-y-4 rounded-2xl border-2 border-tinta bg-white p-6 lg:col-span-2">
        <h2 className="font-display text-2xl uppercase">{editandoId ? 'Editar profesional' : 'Nuevo profesional'}</h2>

        {campos.map(({ clave, etiqueta, placeholder, tipo }) => (
          <label key={clave} className="block">
            <span className="mb-1 block text-sm font-medium">{etiqueta}</span>
            <input
              type={tipo ?? 'text'}
              value={form[clave]}
              onChange={(e) => setForm({ ...form, [clave]: e.target.value })}
              placeholder={placeholder}
              className={`w-full rounded-xl border px-3 py-2.5 ${errores[clave] ? 'border-red-400' : 'border-linea'}`}
            />
            {errores[clave] && <span className="mt-1 block text-xs text-red-600">{errores[clave]}</span>}
          </label>
        ))}

        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {mensaje && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{mensaje}</p>}

        <div className="flex gap-2">
          <button disabled={guardando} className="flex-1 rounded-full bg-marca-600 px-4 py-2.5 font-display uppercase tracking-wide text-white hover:bg-marca-700 disabled:opacity-50">
            {guardando ? 'Guardando…' : editandoId ? 'Guardar cambios' : 'Crear profesional'}
          </button>
          {editandoId && (
            <button type="button" onClick={limpiar} className="rounded-full border-2 border-linea px-4 py-2 font-display text-sm uppercase hover:border-tinta">
              Cancelar
            </button>
          )}
        </div>
      </form>

      {/* Listado */}
      <div className="lg:col-span-3">
        <h2 className="mb-3 font-display text-2xl uppercase">Equipo ({profesionales.length})</h2>
        <ul className="divide-y divide-linea rounded-2xl border border-linea bg-white">
          {profesionales.map((p) => (
            <li key={p.id} className="flex items-center gap-4 p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-tinta font-display uppercase text-crema">
                {p.nombre.slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg uppercase">{p.nombre}</p>
                <p className="truncate text-sm text-slate-500">
                  {[p.especialidad, p.telefono, p.email].filter(Boolean).join(' · ') || 'Sin datos adicionales'}
                </p>
              </div>
              <button onClick={() => editar(p)} aria-label={`Editar a ${p.nombre}`} title="Editar"
                className="rounded-full border border-linea p-2 hover:bg-crema">
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button onClick={() => eliminar(p)} aria-label={`Eliminar a ${p.nombre}`} title="Eliminar"
                className="rounded-full border border-linea p-2 text-red-600 hover:bg-red-50">
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}