import pg from 'pg'
import { createDatabaseConnector } from '@aws-amplifygen3/db-js'

// Las columnas bigint (ids, count) llegan como texto: las convertimos a número
pg.types.setTypeParser(20, (v) => parseInt(v, 10))

let poolPromise: Promise<pg.Pool> | undefined

export function getPool() {
  poolPromise ??= createDatabaseConnector()
    .pgConfig()
    .then((config) => new pg.Pool(config))
  return poolPromise
}

export async function query<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []) {
  const pool = await getPool()
  const result = await pool.query<T>(sql, params)
  return result.rows
}

// Ejecuta varias consultas como una sola unidad: o se guardan todas o ninguna
export async function transaccion<T>(fn: (cliente: pg.PoolClient) => Promise<T>): Promise<T> {
  const pool = await getPool()
  const cliente = await pool.connect()
  try {
    await cliente.query('begin')
    const resultado = await fn(cliente)
    await cliente.query('commit')
    return resultado
  } catch (e) {
    await cliente.query('rollback')
    throw e
  } finally {
    cliente.release()
  }
}