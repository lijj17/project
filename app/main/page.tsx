import { getTreeConfig } from '@/app/actions/config'
import { getLeavesSince, getRegionalStats, getStats } from '@/app/actions/signing'
import { MainScreen } from '@/components/main/main-screen'

export const dynamic = 'force-dynamic'
export const metadata = { title: '毕业签名树 · 主展示' }

export default async function Page() {
  const [config, leaves, stats, regions] = await Promise.all([
    getTreeConfig(),
    getLeavesSince(0),
    getStats(),
    getRegionalStats(),
  ])

  return (
    <MainScreen
      initialConfig={config}
      initialLeaves={leaves}
      initialStats={stats}
      initialRegions={regions}
    />
  )
}
