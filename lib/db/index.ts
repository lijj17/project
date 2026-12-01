import { drizzle } from 'drizzle-orm/neon-serverless'
import { Pool, neonConfig } from '@neondatabase/serverless'
import { getServerEnv } from '@/lib/cf-env'
import * as schema from './schema'

// Neon 的无服务器驱动用 HTTP / WebSocket，而非原生 TCP，
// 这是 Cloudflare Workers 官方推荐的连法，无需 node-postgres 的 pg-cloudflare 层。
// 在 Workers 中必须显式提供 WebSocket 构造函数；本地 Node 22+ 也有全局 WebSocket。
if (typeof WebSocket !== 'undefined') {
  neonConfig.webSocketConstructor = WebSocket
}

const globalForDb = globalThis as unknown as { neonPool?: Pool }

function createPool() {
  return new Pool({
    connectionString: getServerEnv('DATABASE_URL'),
    max: 10,
    idleTimeoutMillis: 10_000,
  })
}

export const pool = globalForDb.neonPool ?? createPool()

if (process.env.NODE_ENV !== 'production') globalForDb.neonPool = pool

export const db = drizzle(pool, { schema })
