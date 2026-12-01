import { getLeavesByRegion, getRegionalStats } from '@/app/actions/signing'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const name = searchParams.get('name') ?? ''
  const type = searchParams.get('type') ?? 'province'

  try {
    if (!name) {
      return NextResponse.json({ regions: await getRegionalStats() })
    }
    if (!['province', 'country', 'field'].includes(type)) {
      return NextResponse.json({ error: 'invalid type' }, { status: 400 })
    }
    const leaves = await getLeavesByRegion(name, type as 'province' | 'country' | 'field')
    return NextResponse.json({ leaves })
  } catch (err) {
    console.error('[v0] region query failed:', err)
    return NextResponse.json({ regions: [], leaves: [] }, { status: 200 })
  }
}
