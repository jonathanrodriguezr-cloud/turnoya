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