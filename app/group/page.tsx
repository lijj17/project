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
  const row = regions.find((r) => (r[key as keyof typeof r] as string | null) === name)

  return (
    <GroupScreen
      name={name || '未指定分组'}
      type={type}
      leaves={leaves}
      total={row?.total ?? leaves.length}
      signed={row?.signed ?? leaves.length}
      leafEpoch={config.leafEpoch}
    />
  )
}
