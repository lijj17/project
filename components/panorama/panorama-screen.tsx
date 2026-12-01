'use client'

import { RegionMap } from '@/components/shared/region-map'
import type { RegionStat } from '@/lib/types'
import Link from 'next/link'
import { useState } from 'react'

type View = 'china' | 'world' | 'field'

const TABS: { key: View; label: string }[] = [
  { key: 'china', label: '中国地图' },
  { key: 'world', label: '世界地图' },
  { key: 'field', label: '领域分布' },
]

function TransitionLeaves() {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="absolute left-1/2 top-1/2 h-3 w-2 animate-leaf-scatter rounded-full bg-primary/60"
          style={
            {
              animationDelay: `${i * 60}ms`,
              '--dx': `${Math.cos((i / 18) * Math.PI * 2) * 60}vw`,
              '--dy': `${Math.sin((i / 18) * Math.PI * 2) * 45}vh`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

function FocusOverlay({ label }: { label: string }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden bg-background/85 backdrop-blur-sm">
      <div
        className="absolute left-1/2 top-1/2 animate-focus-zoom rounded-full border-4 border-primary/60"
        style={{ width: '42vmin', height: '42vmin' }}
      />
      <div
        className="absolute left-1/2 top-1/2 animate-focus-zoom rounded-full border-2 border-primary/40"
        style={{ width: '68vmin', height: '68vmin', animationDelay: '120ms' }}
      />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/40 bg-card/95 px-6 py-3 text-center shadow-lg">
        <p className="font-heading text-2xl font-bold text-primary">{label}</p>
        <p className="mt-1 text-xs text-muted-foreground">正在聚焦该地区的成长之树</p>
      </div>
    </div>
  )
}

export function PanoramaScreen({
  initialView,
  regions,
}: {
  initialView: View
  regions: RegionStat[]
}) {
  const [view, setView] = useState<View>(initialView)
  const [transitioning, setTransitioning] = useState(false)
  const [focusLabel, setFocusLabel] = useState<string | null>(null)

  function switchView(next: View) {
    if (next === view) return
    setTransitioning(true)
    setTimeout(() => {
      setView(next)
      setTransitioning(false)
    }, 700)
  }

  function enterGroup(name: string) {
    setFocusLabel(name)
    setTimeout(() => {
      window.location.href = `/group?type=${view === 'field' ? 'field' : view === 'china' ? 'province' : 'country'}&name=${encodeURIComponent(name)}`
    }, 1000)
  }

  function returnToMain(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault()
    if (focusLabel) return
    setFocusLabel('上海')
    setTimeout(() => {
      window.location.href = '/main'
    }, 1000)
  }

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background">
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between p-6">
        <div>
          <Link
            href="/main"
            onClick={returnToMain}
            className="text-sm text-muted-foreground hover:text-primary"
          >
            ← 返回主展示
          </Link>
          <h1 className="mt-2 font-heading text-3xl font-bold text-primary">
            毕业生全景分布
          </h1>
        </div>
        <nav className="flex gap-2 rounded-full border border-border bg-card/85 p-1 backdrop-blur">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => switchView(tab.key)}
              className={`rounded-full px-5 py-2 text-sm transition-colors ${
                view === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      <div
        key={view}
        className={`absolute inset-0 top-24 animate-view-in ${transitioning ? 'opacity-60' : ''}`}
      >
        <RegionMap regions={regions} mode={view} onSelect={enterGroup} />
      </div>

      {transitioning && <TransitionLeaves />}
      {focusLabel && <FocusOverlay label={focusLabel} />}
    </main>
  )
}
