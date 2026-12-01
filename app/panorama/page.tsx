import { getRegionalStats } from '@/app/actions/signing'
import { PanoramaScreen } from '@/components/panorama/panorama-screen'

export const dynamic = 'force-dynamic'
export const metadata = { title: '毕业签名树 · 全景' }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const params = await searchParams
  const view = ['china', 'world', 'field'].includes(params.view ?? '')
    ? (params.view as 'china' | 'world' | 'field')
    : 'china'
  const regions = await getRegionalStats()

  return <PanoramaScreen initialView={view} regions={regions} />
}
