'use client'

import { normalizeFieldCategory } from '@/lib/types'
import type { RegionStat } from '@/lib/types'
import { useEffect, useMemo, useRef, useState } from 'react'

const PROVINCE_CENTERS: Record<string, [number, number]> = {
  北京: [116.4, 39.9], 上海: [121.47, 31.23], 天津: [117.2, 39.13],
  重庆: [106.55, 29.56], 河北: [114.5, 38.05], 山西: [112.55, 37.87],
  辽宁: [123.43, 41.8], 吉林: [125.32, 43.9], 黑龙江: [126.64, 45.76],
  江苏: [118.8, 32.06], 浙江: [120.15, 30.27], 安徽: [117.28, 31.86],
  福建: [119.3, 26.08], 江西: [115.89, 28.68], 山东: [117.0, 36.65],
  河南: [113.62, 34.75], 湖北: [114.3, 30.92], 湖南: [112.94, 28.23],
  广东: [113.26, 23.13], 海南: [110.35, 20.02], 四川: [104.07, 30.67],
  贵州: [106.63, 26.65], 云南: [102.71, 25.04], 陕西: [108.95, 34.27],
  甘肃: [103.83, 36.06], 青海: [101.78, 36.62], 内蒙古: [111.75, 40.82],
  广西: [108.37, 22.82], 西藏: [91.13, 29.65], 宁夏: [106.23, 38.47],
  新疆: [87.62, 43.79], 香港: [114.17, 22.32], 澳门: [113.54, 22.19],
  台湾: [121.5, 25.03],
}

const COUNTRY_CENTERS: Record<string, [number, number]> = {
  中国: [104, 35], 美国: [-98, 39], 英国: [-2, 54], 德国: [10, 51],
  法国: [2, 46], 日本: [138, 37], 新加坡: [103.8, 1.35], 加拿大: [-106, 56],
  澳大利亚: [134, -25], 韩国: [128, 36], 荷兰: [5, 52], 瑞士: [8, 47],
}

function saplingSvg(color: string, total: number) {
  const label = `${total}人`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M22 64 L22 42" stroke="#5a4326" stroke-width="3"/><path d="M22 42 C10 38 8 26 22 14 C36 26 34 38 22 42Z" fill="${color}" stroke="#27500a" stroke-width="1.5"/><rect x="42" y="8" width="52" height="24" rx="12" fill="#ffffff" stroke="${color}" stroke-width="2"/><text x="68" y="25" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#274e13">${label}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const CANOPY_COLORS = [
  ['#4f8f57', '#6aa563', '#3d7a4b'],
  ['#3f8f5c', '#63ad6c', '#2f7546'],
  ['#5a9c5f', '#7bb56f', '#3d7a4b'],
]
const MAX_PEOPLE_PER_TREE = 8

function hashString(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function splitTreeCounts(total: number) {
  const trees = Math.min(6, Math.max(1, Math.ceil(total / MAX_PEOPLE_PER_TREE)))
  const base = Math.floor(total / trees)
  const remainder = total % trees
  return Array.from({ length: trees }, (_, i) => base + (i < remainder ? 1 : 0))
}

function ForestTree({ count, seed }: { count: number; seed: number }) {
  const height = 56 + count * 7
  const [dark, light, mid] = CANOPY_COLORS[seed % CANOPY_COLORS.length]
  return (
    <svg
      viewBox="0 0 100 140"
      style={{ height, width: height * 0.72 }}
      aria-hidden="true"
    >
      <path
        d="M50 140 L50 84"
        stroke="#6b4f2a"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="50" cy="56" r="38" fill={dark} />
      <circle cx="27" cy="68" r="25" fill={light} />
      <circle cx="73" cy="68" r="25" fill={mid} />
      <circle cx="50" cy="37" r="22" fill={light} opacity="0.85" />
    </svg>
  )
}

export function RegionMap({
  regions,
  mode,
  onSelect,
}: {
  regions: RegionStat[]
  mode: 'china' | 'world' | 'field'
  onSelect: (name: string) => void
}) {
  const key = process.env.NEXT_PUBLIC_TMAP_KEY
  const canUseMap = Boolean(key && !key.includes('Please apply') && mode !== 'field')
  const hostRef = useRef<HTMLDivElement>(null)
  const [mapError, setMapError] = useState(false)

  const items = useMemo(() => {
    const map = new Map<string, RegionStat>()
    for (const r of regions) {
      const name =
        mode === 'china'
          ? r.province
          : mode === 'world'
            ? r.country
            : normalizeFieldCategory(r.fieldCategory)
      if (!name) continue
      const prev = map.get(name) ?? { ...r, total: 0, signed: 0 }
      prev.total += r.total
      prev.signed += r.signed
      map.set(name, prev)
    }
    return [...map.entries()].map(([name, stat]) => ({ name, ...stat }))
  }, [regions, mode])

  useEffect(() => {
    if (!canUseMap || !hostRef.current || items.length === 0) return
    let disposed = false
    const centers = mode === 'china' ? PROVINCE_CENTERS : COUNTRY_CENTERS

    const init = () => {
      if (disposed || !hostRef.current) return
      const TMap = (window as any).TMap
      if (!TMap) {
        setMapError(true)
        return
      }
      try {
        const map = new TMap.Map(hostRef.current, {
          zoom: mode === 'china' ? 4 : 2,
          center: new TMap.LatLng(...(mode === 'china' ? [35, 104] : [30, 60])),
        })
        const styles: Record<string, any> = {}
        const geometries = items
          .map((item, i) => {
            const center = centers[item.name]
            if (!center) return null
            const styleId = `s${i}`
            styles[styleId] = new TMap.MarkerStyle({
              width: 96,
              height: 64,
              anchor: { x: 22, y: 64 },
              src: saplingSvg(
                ['#6fae4f', '#3f8f5c', '#a5c85b'][i % 3],
                item.total,
              ),
            })
            return {
              id: String(i),
              styleId,
              position: new TMap.LatLng(center[1], center[0]),
              properties: { name: item.name },
            }
          })
          .filter(Boolean)

        const markers = new TMap.MultiMarker({ map, styles, geometries })
        markers.on('click', (evt: any) => {
          const name = evt.geometry?.properties?.name
          if (name) onSelect(name)
        })
      } catch (err) {
        console.error('[v0] TMap init failed', err)
        setMapError(true)
      }
    }

    const existing = (window as any).TMap
    if (existing) init()
    else {
      const script = document.createElement('script')
      script.src = `https://map.qq.com/api/gljs?v=1.exp&key=${key}`
      script.async = true
      script.onload = init
      script.onerror = () => setMapError(true)
      document.head.appendChild(script)
    }
    return () => {
      disposed = true
    }
  }, [canUseMap, items, key, mode, onSelect])

  if (canUseMap && !mapError) {
    return (
      <div className="relative h-full w-full">
        <div ref={hostRef} className="h-full w-full" />
        <p className="absolute bottom-3 left-3 z-10 rounded-lg bg-card/90 px-3 py-1 text-xs text-muted-foreground">
          树苗数字为「毕业生人数」，点击可查看分组详情
        </p>
      </div>
    )
  }

  if (mode === 'field') {
    const columns = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(items.length))))
    const rows = Math.max(1, Math.ceil(items.length / columns))

    return (
      <div className="relative h-full w-full overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 120%, #e2efdb 0%, transparent 62%)',
          }}
        />
        <svg
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 w-full"
          viewBox="0 0 1000 240"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 150 Q 180 80 360 145 T 720 135 T 1000 150 V240 H0Z"
            fill="#d6e8cf"
            opacity="0.65"
          />
          <path
            d="M0 190 Q 240 120 480 185 T 1000 175 V240 H0Z"
            fill="#c6ddbb"
            opacity="0.7"
          />
        </svg>

        {items.map((item, i) => {
          const seed = hashString(item.name)
          const col = i % columns
          const row = Math.floor(i / columns)
          const jitterX = ((seed % 1000) / 1000 - 0.5) * 8
          const jitterY = (((seed >>> 10) % 1000) / 1000 - 0.5) * 6
          const x = ((col + 0.5) / columns) * 100 + jitterX
          const y = ((row + 0.5) / rows) * 76 + 12 + jitterY
          const counts = splitTreeCounts(item.total)

          return (
            <button
              key={item.name}
              type="button"
              onClick={() => onSelect(item.name)}
              title={`${item.name}：${item.total} 人，${counts.length} 棵树`}
              className="absolute flex flex-col items-center gap-1 transition-transform duration-300 hover:z-10 hover:scale-105"
              style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -100%)' }}
            >
              <div className="flex items-end gap-0.5">
                {counts.map((count, j) => (
                  <ForestTree key={j} count={count} seed={seed + j} />
                ))}
              </div>
              <span className="whitespace-nowrap rounded-full bg-card/90 px-2 py-0.5 text-xs font-medium text-foreground shadow-sm ring-1 ring-border/60">
                {item.name} · {item.total}人
              </span>
              {counts.length > 1 && (
                <span className="text-[10px] text-muted-foreground">
                  拆为 {counts.length} 棵树
                </span>
              )}
            </button>
          )
        })}

        <p className="absolute bottom-3 left-3 z-10 rounded-lg bg-card/90 px-3 py-1 text-xs text-muted-foreground">
          树木越大代表人数越多；人数较多时拆为多棵树，点击可查看分组详情
        </p>
      </div>
    )
  }

  return (
    <div className="h-full w-full overflow-auto p-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {items.map((item) => (
          <button
            key={item.name}
            type="button"
            onClick={() => onSelect(item.name)}
            className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card/80 p-4 transition-colors hover:border-primary"
          >
            <svg viewBox="0 0 40 52" className="h-12 w-9">
              <path d="M20 52 L20 32" stroke="#6b4f2a" strokeWidth="3" />
              <path
                d="M20 32 C8 28 7 16 20 4 C33 16 32 28 20 32Z"
                fill="#5a9c5f"
                stroke="#2f6b3a"
              />
            </svg>
            <span className="text-sm font-medium text-foreground">{item.name}</span>
            <span className="text-xs text-muted-foreground">
              {item.total} 人
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
