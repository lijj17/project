import { getServerEnv } from '@/lib/cf-env'
import { NextResponse } from 'next/server'

async function probe(name: string, url: string, init: RequestInit) {
  const started = Date.now()
  try {
    const res = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(15000),
    } as RequestInit)
    const text = (await res.text()).slice(0, 300)
    return { name, status: res.status, ms: Date.now() - started, body: text }
  } catch (e) {
    return { name, error: e instanceof Error ? e.message : String(e), ms: Date.now() - started }
  }
}

export async function GET() {
  const token = getServerEnv('BLOB_READ_WRITE_TOKEN') || ''
  const storeId = token.split('_')[3] || ''
  const pathname = `probe-${Date.now()}.txt`
  const body = new Uint8Array([104, 105])
  const baseHeaders: Record<string, string> = {
    authorization: `Bearer ${token}`,
    'x-api-version': '7',
    'x-vercel-blob-access': 'public',
    'x-content-type': 'text/plain',
  }
  const results = []
  results.push(await probe('github-control', 'https://api.github.com', { method: 'GET' }))
  results.push(await probe('vercel-api-blob', `https://vercel.com/api/blob/${pathname}`, {
    method: 'PUT',
    headers: { ...baseHeaders, 'x-vercel-blob-store-id': storeId },
    body,
  }))
  results.push(await probe('blob-vercel-storage', `https://blob.vercel-storage.com/${pathname}`, {
    method: 'PUT',
    headers: { ...baseHeaders, 'x-vercel-blob-store-id': storeId },
    body,
  }))
  results.push(await probe('store-public-domain', `https://${storeId}.public.blob.vercel-storage.com/${pathname}`, {
    method: 'PUT',
    headers: baseHeaders,
    body,
  }))
  return NextResponse.json({ tokenPresent: Boolean(token), storeId, results })
}
