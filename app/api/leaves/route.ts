import { getTreeConfig } from '@/app/actions/config'
import { getLeavesSince, getStats } from '@/app/actions/signing'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    console.error('[v0] leaves query failed, retrying once:', err)
    return await fn()
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const since = Number(searchParams.get('since') ?? '0') || 0

  try {
    const [leaves, stats, config] = await withRetry(() =>
      Promise.all([getLeavesSince(since), getStats(), getTreeConfig()]),
    )

    return NextResponse.json({ leaves, stats, config })
  } catch (err) {
    console.error('[v0] leaves query failed after retry:', err)
    return NextResponse.json(
      { leaves: [], stats: null, config: null },
      { status: 200 },
    )
  }
}
