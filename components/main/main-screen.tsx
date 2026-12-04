'use client'

import { Leaf } from '@/components/shared/leaf'
import { StudentDialog } from '@/components/shared/student-dialogs'
import type { TreeConfig } from '@/app/actions/config'
import { placeLeaves } from '@/lib/leaf-layout'
import type { DisplayLeaf, PlacedLeaf, RegionStat, Stats } from '@/lib/types'
import useSWR from 'swr'
import { useCallback, useEffect, useRef, useState } from 'react'

type ApiResponse = {
  leaves: DisplayLeaf[]
  stats: Stats
  config: TreeConfig
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

type PanoramaView = 'china' | 'world' | 'field'

function JourneyOverlay({ regions }: { regions: RegionStat[] }) {
  const grouped = new Map<string, { signed: number; total: number }>()
  for (const region of regions) {
    const name = region.province || region.country || region.fieldCategory
    if (!name) continue
    const prev = grouped.get(name) ?? { signed: 0, total: 0 }
    prev.signed += region.signed
    prev.total += region.total
    grouped.set(name, prev)
  }
  const targets = [...grouped.entries()].slice(0, 6)

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden bg-background/85 backdrop-blur-sm">
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="absolute left-1/2 top-1/2 h-3 w-2 animate-leaf-journey rounded-full bg-primary/70"
          style={
            {
              animationDelay: `${i * 35}ms`,
              '--dx': `${Math.cos((i / 18) * Math.PI * 2) * 55}vw`,
              '--dy': `${Math.sin((i / 18) * Math.PI * 2) * 42}vh`,
              '--rot': `${180 + i * 12}deg`,
            } as React.CSSProperties
          }
        />
      ))}
      {targets.map(([name, stat], i) => (
        <div
          key={name}
          className="absolute flex animate-sapling-arrive flex-col items-center gap-1"
          style={
            {
              left: `${12 + (i % 3) * 30}%`,
              top: `${24 + Math.floor(i / 3) * 32}%`,
              animationDelay: `${420 + i * 70}ms`,
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 40 52" className="h-10 w-8">
            <path d="M20 52 L20 32" stroke="#6b4f2a" strokeWidth="3" />
            <path
              d="M20 32 C8 28 7 16 20 4 C33 16 32 28 20 32Z"
              fill="#5a9c5f"
              stroke="#2f6b3a"
            />
          </svg>
          <span className="rounded-full border border-primary/30 bg-card px-2 py-0.5 text-xs font-medium text-primary">
            {name} {stat.signed}/{stat.total}
          </span>
        </div>
      ))}
      <p className="absolute bottom-10 left-1/2 -translate-x-1/2 font-heading text-lg text-primary">
        树叶正飞向各地，汇聚成毕业生的足迹……
      </p>
    </div>
  )
}

export function MainScreen({
  initialConfig,
  initialLeaves,
  initialStats,
  initialRegions,
}: {
  initialConfig: TreeConfig
  initialLeaves: DisplayLeaf[]
  initialStats: Stats
  initialRegions: RegionStat[]
}) {
  const sinceRef = useRef(0)
  const epochRef = useRef(initialConfig.leafEpoch)
  const [leaves, setLeaves] = useState<PlacedLeaf[]>(() =>
    placeLeaves(initialLeaves, 0, false),
  )
  const [stats, setStats] = useState(initialStats)
  const [config, setConfig] = useState(initialConfig)
  const [dialogLeaf, setDialogLeaf] = useState<DisplayLeaf | null>(null)
  const [dialogLevel, setDialogLevel] = useState<1 | 2>(1)
  const [leavingTo, setLeavingTo] = useState<PanoramaView | null>(null)
  // 参考图风格：人数少时叶片大而层次分明，超过阈值后缩小避免严重堆叠
  const leafSize: 'large' | 'small' =
    leaves.length > config.leafNameThreshold ? 'small' : 'large'

  function leaveForPanorama(view: PanoramaView) {
    if (leavingTo) return
    setLeavingTo(view)
    setTimeout(() => {
      window.location.href = `/panorama?view=${view}`
    }, 1000)
  }

  useEffect(() => {
    if (initialLeaves.length) {
      sinceRef.current = Math.max(...initialLeaves.map((l) => l.id))
    }
  }, [initialLeaves])

  const { data } = useSWR<ApiResponse>(
    () => `/api/leaves?since=${sinceRef.current}`,
    fetcher,
    { refreshInterval: 1500 },
  )

  useEffect(() => {
    if (!data?.config) return
    if (data.config.leafEpoch !== epochRef.current) {
      epochRef.current = data.config.leafEpoch
      sinceRef.current = 0
      setLeaves([])
    }
    setConfig(data.config)
    if (data.stats) setStats(data.stats)
    if (!data.leaves?.length) return

    const maxId = Math.max(...data.leaves.map((l) => l.id))
    if (maxId > sinceRef.current) sinceRef.current = maxId

    setLeaves((prev) => [...prev, ...placeLeaves(data.leaves, prev.length, true)])
    setTimeout(() => {
      const ids = new Set(data.leaves.map((leaf) => leaf.id))
      setLeaves((prev) =>
        prev.map((l) => (ids.has(l.id) ? { ...l, growing: false } : l)),
      )
    }, 3200)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const openLeaf = useCallback((leaf: DisplayLeaf) => {
    setDialogLeaf(leaf)
    setDialogLevel(1)
  }, [])

  const fieldStats = initialRegions.reduce<Record<string, { total: number; signed: number }>>(
    (acc, r) => {
      const name = r.fieldCategory || '未分类'
      acc[name] ??= { total: 0, signed: 0 }
      acc[name].total += r.total
      acc[name].signed += r.signed
      return acc
    },
    {},
  )

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background">
      <header className="absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-6 p-6">
        <div className="flex items-center gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/zhan-renzuo-calligraphy.jpg"
            alt="詹仁左教授题字：卓越工程师成长之树"
            className="h-28 w-auto object-contain mix-blend-multiply"
          />
          <div className="hidden lg:block">
            <h1 className="font-heading text-2xl font-bold text-primary">
              {config.treeName}
            </h1>
            <p className="text-sm text-muted-foreground">
              每一位毕业生都在此留下青春的名字
            </p>
          </div>
        </div>
        <nav className="flex gap-3">
          {([
            ['china', '中国地图'],
            ['world', '世界地图'],
            ['field', '领域分布'],
          ] as const).map(([view, label]) => (
            <button
              key={view}
              type="button"
              onClick={() => leaveForPanorama(view)}
              className="rounded-full border border-primary/30 bg-card/80 px-5 py-2 text-sm text-primary backdrop-blur transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {config.showStats && (
        <section className="absolute left-6 top-48 z-20 w-52 space-y-3">
          <div className="rounded-2xl border border-border bg-card/85 p-4 backdrop-blur">
            <p className="text-xs text-muted-foreground">已签名</p>
            <p className="font-heading text-3xl font-bold text-primary">
              {stats.signedStudents}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card/85 p-4 backdrop-blur">
            <p className="text-xs text-muted-foreground">未签名</p>
            <p className="font-heading text-3xl font-bold text-foreground">
              {Math.max(stats.totalStudents - stats.signedStudents, 0)}
            </p>
          </div>
        </section>
      )}

      {config.showFields && (
        <section className="absolute right-6 top-48 z-20 w-56 rounded-2xl border border-border bg-card/85 p-4 backdrop-blur">
          <p className="mb-3 text-xs text-muted-foreground">各领域人数</p>
          <div className="max-h-[46vh] space-y-2 overflow-auto pr-1">
            {Object.entries(fieldStats).map(([name, value]) => (
              <div key={name} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-foreground">{name}</span>
                <span className="tabular-nums text-primary">{value.signed}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {config.showRoster && (
        <section className="absolute bottom-6 left-6 z-20 w-56 rounded-2xl border border-border bg-card/85 p-4 backdrop-blur">
          <p className="mb-2 text-xs text-muted-foreground">毕业生名单</p>
          <div className="max-h-[38vh] space-y-1 overflow-auto pr-1">
            {leaves.map((leaf) => (
              <button
                key={leaf.id}
                type="button"
                onClick={() => openLeaf(leaf)}
                className="block w-full truncate text-left text-xs text-foreground hover:text-primary"
              >
                {leaf.name} · {leaf.college ?? ''}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="absolute inset-0 flex items-end justify-center">
        <div className="relative aspect-square h-full max-h-[94vh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={config.treeBackground || '/graduation-tree.png'}
            alt="卓越工程师成长之树"
            className="absolute inset-0 h-full w-full animate-canopy-sway object-contain"
          />
          {leaves
            .filter((leaf) => leaf.growing)
            .map((leaf) => (
              <span
                key={`fly-${leaf.id}`}
                aria-hidden
                className="pointer-events-none absolute z-20 h-3 w-3 animate-flash-fly rounded-full bg-amber-200 shadow-[0_0_18px_6px_rgba(253,230,138,0.75)]"
                style={
                  {
                    '--tx': `${leaf.targetX}%`,
                    '--ty': `${leaf.targetY}%`,
                  } as React.CSSProperties
                }
              />
            ))}
          {leaves.map((leaf) => (
            <Leaf
              key={leaf.id}
              leaf={leaf}
              onClick={() => openLeaf(leaf)}
              display="leaf"
              size={leafSize}
              nameStyle={config.leafNameStyle}
            />
          ))}
        </div>
      </div>

      {leavingTo && <JourneyOverlay regions={initialRegions} />}

      <StudentDialog
        leaf={dialogLeaf}
        level={dialogLevel}
        onClose={() => setDialogLeaf(null)}
        onNext={() => setDialogLevel(2)}
      />
    </main>
  )
}
