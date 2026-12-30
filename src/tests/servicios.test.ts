import { describe, it, expect, vi, afterEach } from 'vitest'

import {
  servicioSchema,
  obtenerServicio,
  eliminarServicio
} from '../server/services/servicios.service'

import { serviciosRepo } from '../server/repositories/servicios.repo'

describe('Pruebas unitarias de TurnoYa', () => {

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('UT-01: acepta un servicio válido', () => {
    const servicio = {
      nombre: 'Corte clásico',
      duracion_min: 30,
      precio: 20000,
      activo: true
    }

    const resultado = servicioSchema.safeParse(servicio)

    expect(resultado.success).toBe(true)
  })

  it('UT-02: rechaza precios negativos', () => {
    const servicio = {
      nombre: 'Corte clásico',
      duracion_min: 30,
      precio: -20000,
      activo: true
    }

    const resultado = servicioSchema.safeParse(servicio)

    expect(resultado.success).toBe(false)
  })

  it('UT-03: detecta servicios inexistentes', async () => {
    vi.spyOn(serviciosRepo, 'obtener')
      .mockResolvedValueOnce(null)

    await expect(
      obtenerServicio(999999)
    ).rejects.toThrow('Servicio no encontrado')
  })

  it('UT-04: impide eliminar servicios con citas futuras', async () => {
    vi.spyOn(serviciosRepo, 'obtener')
      .mockResolvedValueOnce({
        id: 1,
        nombre: 'Corte clásico',
        duracion_min: 30,
        precio: 20000,
        activo: true,
        creado_en: new Date().toISOString()
      })

    vi.spyOn(serviciosRepo, 'contarCitasFuturas')
      .mockResolvedValueOnce(2)

    const eliminar = vi.spyOn(serviciosRepo, 'eliminar')

    await expect(
      eliminarServicio(1)
    ).rejects.toThrow(
      'No se puede eliminar: el servicio tiene citas pendientes'
    )

    expect(eliminar).not.toHaveBeenCalled()
  })

})
