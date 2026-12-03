import { getTreeConfig } from '@/app/actions/config'
import {
  getLeavesByRegion,
  getLeavesSince,
  getRegionalStats,
  getStats,
} from '@/app/actions/signing'
import { normalizeFieldCategory } from '@/lib/types'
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
  const type = searchParams.get('type')
  const name = searchParams.get('name')

  if (type && ['province', 'country', 'field'].includes(type) && name) {
    try {
      const [allLeaves, regions, config] = await withRetry(() =>
        Promise.all([
          getLeavesByRegion(name, type as 'province' | 'country' | 'field'),
          getRegionalStats(),
          getTreeConfig(),
        ]),
      )
      const leaves = since
        ? allLeaves.filter((leaf) => leaf.id > since)
        : allLeaves
      const key = type === 'field' ? 'fieldCategory' : type
      const matched = regions.filter((r) => {
        const value =
          type === 'field'
            ? normalizeFieldCategory(r.fieldCategory)
            : (r[key as keyof typeof r] as string | null)
        return value === name
      })
      const total = matched.reduce((sum, r) => sum + r.total, 0)
      const signed = matched.reduce((sum, r) => sum + r.signed, 0)
      return NextResponse.json({
        config,
        group: {
          leaves,
          total: total || leaves.length,
          signed: signed || leaves.length,
        },
      })
    } catch (err) {
      console.error('[v0] group leaves query failed after retry:', err)
      return NextResponse.json({ config: null, group: null })
    }
  }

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
