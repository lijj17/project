import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const out: Record<string, unknown> = {}
  for (const url of ['https://example.com', 'https://vercel.com/api/blob']) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
      out[url] = { status: response.status }
    } catch (error) {
      out[url] = { error: error instanceof Error ? error.message : String(error) }
    }
  }
  return NextResponse.json(out)
}
