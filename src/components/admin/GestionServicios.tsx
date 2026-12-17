'use client'

import { useEffect, useState } from 'react'
import { Pencil, Scissors, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { formatoPrecio } from '@/lib/formato'
import type { Servicio } from '@/lib/tipos'

type Formulario = { nombre: string; duracion_min: string; precio: string }
type Errores = Partial<Record<keyof Formulario, string>>

const VACIO: Formulario = { nombre: '', duracion_min: '30', precio: '' }

// Validación en el cliente (las mismas reglas que valida el backend con Zod)
function validar(f: Formulario): Errores {
  const errores: Errores = {}
  if (f.nombre.trim().length < 3) errores.nombre = 'Mínimo 3 caracteres'
  const duracion = Number(f.duracion_min)
  if (!Number.isInteger(duracion) || duracion < 10 || duracion > 240) {
    errores.duracion_min = 'Entre 10 y 240 minutos'
  }
  const precio = Number(f.precio)
  if (!Number.isInteger(precio) || precio <= 0) errores.precio = 'Debe ser un número entero mayor a 0'
  return errores
}

export default function GestionServicios() {
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [form, setForm] = useState<Formulario>(VACIO)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [errores, setErrores] = useState<Errores>({})
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function cargar() {
    try {
      setServicios(await api<Servicio[]>('/api/servicios'))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  function editar(s: Servicio) {
    setEditandoId(s.id)
    setForm({ nombre: s.nombre, duracion_min: String(s.duracion_min), precio: String(s.precio) })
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
    if (Object.keys(nuevosErrores).length > 0) return // no se envía nada si hay errores

    setGuardando(true)
    const body = { nombre: form.nombre.trim(), duracion_min: Number(form.duracion_min), precio: Number(form.precio) }
    try {
      if (editandoId) {
        await api(`/api/servicios/${editandoId}`, { metodo: 'PUT', body })
        setMensaje('Servicio actualizado')
      } else {
        await api('/api/servicios', { metodo: 'POST', body })
        setMensaje('Servicio creado')
      }
      limpiar()
      await cargar()
    } catch (e) {
      setError((e as Error).message) // por ejemplo, 409 si el nombre ya existe
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(s: Servicio) {
    if (!confirm(`¿Eliminar el servicio "${s.nombre}"?`)) return
    setError('')
    setMensaje('')
    try {
      await api(`/api/servicios/${s.id}`, { metodo: 'DELETE' })
      setMensaje('Servicio eliminado')
      if (editandoId === s.id) limpiar()
      await cargar()
    } catch (e) {
      setError((e as Error).message) // por ejemplo, si tiene citas pendientes
    }
  }

  const claseInput = (campo: keyof Formulario) =>
    `w-full rounded-xl border px-3 py-2.5 ${errores[campo] ? 'border-red-400' : 'border-linea'}`

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Formulario de registro / edición */}
      <form onSubmit={guardar} noValidate className="h-fit space-y-4 rounded-2xl border-2 border-tinta bg-white p-6 lg:col-span-2">
        <h2 className="font-display text-2xl uppercase">{editandoId ? 'Editar servicio' : 'Nuevo servicio'}</h2>

        <label className="block">
          <span className="mb-1 block text-sm font-medium">Nombre</span>
          <input
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            placeholder="Corte degradado"
            className={claseInput('nombre')}
          />
          {errores.nombre && <span className="mt-1 block text-xs text-red-600">{errores.nombre}</span>}
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Duración (min)</span>
            <input
              type="number"
              inputMode="numeric"
              value={form.duracion_min}
              onChange={(e) => setForm({ ...form, duracion_min: e.target.value })}
              className={claseInput('duracion_min')}
            />
            {errores.duracion_min && <span className="mt-1 block text-xs text-red-600">{errores.duracion_min}</span>}
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Precio (COP)</span>
            <input
              type="number"
              inputMode="numeric"
              value={form.precio}
              onChange={(e) => setForm({ ...form, precio: e.target.value })}
              placeholder="25000"
              className={claseInput('precio')}
            />
            {errores.precio && <span className="mt-1 block text-xs text-red-600">{errores.precio}</span>}
          </label>
        </div>

        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {mensaje && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{mensaje}</p>}

        <div className="flex gap-2">
          <button disabled={guardando} className="flex-1 rounded-full bg-marca-600 px-4 py-2.5 font-display uppercase tracking-wide text-white hover:bg-marca-700 disabled:opacity-50">
            {guardando ? 'Guardando…' : editandoId ? 'Guardar cambios' : 'Crear servicio'}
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
        <h2 className="mb-3 font-display text-2xl uppercase">Servicios ({servicios.length})</h2>
        <ul className="divide-y divide-linea rounded-2xl border border-linea bg-white">
          {servicios.map((s) => (
            <li key={s.id} className="flex items-center gap-4 p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-crema text-slate-600">
                <Scissors size={18} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg uppercase">{s.nombre}</p>
                <p className="text-sm text-slate-500">{s.duracion_min} min · {formatoPrecio(s.precio)}</p>
              </div>
              <button onClick={() => editar(s)} aria-label={`Editar ${s.nombre}`} title="Editar"
                className="rounded-full border border-linea p-2 hover:bg-crema">
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button onClick={() => eliminar(s)} aria-label={`Eliminar ${s.nombre}`} title="Eliminar"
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