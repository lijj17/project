import { getTreeConfig } from '@/app/actions/config'
import { getLeavesByRegion, getRegionalStats } from '@/app/actions/signing'
import { GroupScreen } from '@/components/group/group-screen'

export const dynamic = 'force-dynamic'
export const metadata = { title: '毕业签名树 · 分组' }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; name?: string }>
}) {
  const params = await searchParams
  const type = (['province', 'country', 'field'].includes(params.type ?? '')
    ? params.type
    : 'province') as 'province' | 'country' | 'field'
  const name = params.name ?? ''
  const [leaves, regions, config] = await Promise.all([
    name ? getLeavesByRegion(name, type) : Promise.resolve([]),
    getRegionalStats(),
    getTreeConfig(),
  ])
  const key = type === 'province' ? 'province' : type === 'country' ? 'country' : 'fieldCategory'
  const matched = regions.filter(
    (r) => (r[key as keyof typeof r] as string | null) === name,
  )
  const total = matched.reduce((sum, r) => sum + r.total, 0)
  const signed = matched.reduce((sum, r) => sum + r.signed, 0)

  return (
    <GroupScreen
      name={name || '未指定分组'}
      type={type}
      leaves={leaves}
      total={total || leaves.length}
      signed={signed || leaves.length}
      leafEpoch={config.leafEpoch}
    />
  )
}
