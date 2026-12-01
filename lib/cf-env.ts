import { getCloudflareContext } from '@opennextjs/cloudflare'

/**
 * 兼容本地 Node 开发与 Cloudflare Workers 的环境变量读取。
 * Workers 的 vars/secrets 可通过 getCloudflareContext().env 获取；
 * 本地 next dev 则继续读 process.env / .env.local。
 */
export function getServerEnv(name: string): string | undefined {
  if (process.env[name]) return process.env[name]
  try {
    const env = getCloudflareContext().env as Record<string, unknown>
    const value = env[name]
    return typeof value === 'string' && value ? value : undefined
  } catch {
    return undefined
  }
}
