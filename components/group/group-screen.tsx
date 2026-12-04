'use client'

import type { TreeConfig } from '@/app/actions/config'
import { Leaf } from '@/components/shared/leaf'
import { StudentDialog } from '@/components/shared/student-dialogs'
import { placeLeaves } from '@/lib/leaf-layout'
import type { DisplayLeaf, PlacedLeaf } from '@/lib/types'
import Link from 'next/link'
import useSWR from 'swr'
import { useEffect, useRef, useState } from 'react'

type ApiResponse = {
  config: TreeConfig | null
  group: {
    leaves: DisplayLeaf[]
    total: number
    signed: number
  } | null
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function RosterList({
  leaves,
  title,
  onSelect,
  emptyText,
}: {
  leaves: DisplayLeaf[]
  title: string
  onSelect: (leaf: DisplayLeaf) => void
  emptyText?: string
}) {
  return (
    <aside className="flex w-1/4 flex-col overflow-hidden border-border bg-card/70 p-5 backdrop-blur">
      <p className="mb-4 font-heading text-base font-bold text-foreground">{title}</p>
      <div className="h-[calc(100%-2.5rem)] space-y-2 overflow-auto pr-2">
        {leaves.map((leaf) => (
          <button
            key={leaf.id}
            type="button"
            onClick={() => onSelect(leaf)}
            className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-background/70 p-3 text-left hover:border-primary"
          >
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">
                {leaf.name}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {leaf.college ?? ''}
              </span>
            </span>
            <span className="h-8 w-12 shrink-0 overflow-hidden rounded bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={leaf.signatureImage}
                alt=""
                className="h-full w-full object-contain"
              />
            </span>
          </button>
        ))}
        {leaves.length === 0 && emptyText && (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        )}
      </div>
    </aside>
  )
}

export function GroupScreen({
  name,
  type,
  leaves: initialLeaves,
  total: initialTotal,
  signed: initialSigned,
  leafEpoch,
}: {
  name: string
  type: string
  leaves: DisplayLeaf[]
  total: number
  signed: number
  leafEpoch: number
}) {
  const [leaves, setLeaves] = useState<PlacedLeaf[]>(() =>
    placeLeaves(initialLeaves, 0, false),
  )
  const [total, setTotal] = useState(initialTotal)
  const [signed, setSigned] = useState(initialSigned)
  const [selected, setSelected] = useState<DisplayLeaf | null>(null)
  const epochRef = useRef(leafEpoch)
  const maxIdRef = useRef(
    initialLeaves.length ? Math.max(...initialLeaves.map((l) => l.id)) : 0,
  )

  const { data } = useSWR<ApiResponse>(
    () =>
      `/api/leaves?type=${type}&name=${encodeURIComponent(name)}&since=${maxIdRef.current}`,
    fetcher,
    { refreshInterval: 1500 },
  )

  useEffect(() => {
    if (!data?.group || !data.config) return
    setTotal(data.group.total)
    setSigned(data.group.signed)
    if (data.config.leafEpoch !== epochRef.current) {
      epochRef.current = data.config.leafEpoch
      maxIdRef.current = 0
      setLeaves([])
      setSelected(null)
    }
    const incoming = data.group.leaves
    if (!incoming.length) return

    const fresh = incoming.filter((leaf) => leaf.id > maxIdRef.current)
    if (!fresh.length) return
    maxIdRef.current = Math.max(...fresh.map((leaf) => leaf.id))

    setLeaves((prev) => [...prev, ...placeLeaves(fresh, prev.length, true)])
    setTimeout(() => {
      const ids = new Set(fresh.map((leaf) => leaf.id))
      setLeaves((prev) =>
        prev.map((leaf) => (ids.has(leaf.id) ? { ...leaf, growing: false } : leaf)),
      )
    }, 3200)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const midpoint = Math.ceil(leaves.length / 2)

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background">
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between p-6">
        <div>
          <Link
            href="/panorama"
            className="text-sm text-muted-foreground hover:text-primary"
          >
            ← 返回全景
          </Link>
          <h1 className="mt-2 font-heading text-3xl font-bold text-primary">
            {name} · 毕业生分组
          </h1>
          <p className="text-sm text-muted-foreground">
            已签名 {signed} 人 / 共 {total} 人
          </p>
        </div>
        <Link
          href="/main"
          className="rounded-full border border-primary/30 bg-card/80 px-5 py-2 text-sm text-primary hover:bg-primary hover:text-primary-foreground"
        >
          回到大树
        </Link>
      </header>

      <div className="absolute inset-0 flex items-stretch pt-28">
        <RosterList
          leaves={leaves.slice(0, midpoint)}
          title="毕业生名单（一）"
          onSelect={setSelected}
          emptyText={leaves.length === 0 ? '该分组暂无签名记录' : undefined}
        />

        <section className="relative flex w-1/2 items-end justify-center p-4">
          <div className="relative aspect-square h-full max-h-[72vh] animate-view-in">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/graduation-tree.png"
              alt="分组小树"
              className="absolute inset-0 h-full w-full object-contain opacity-90"
            />
            {leaves
              .filter((leaf) => leaf.growing)
              .map((leaf) => (
                <span
                  key={`fly-${leaf.id}`}
                  aria-hidden
                  className="pointer-events-none absolute z-20 h-2.5 w-2.5 animate-flash-fly rounded-full bg-amber-200 shadow-[0_0_14px_5px_rgba(253,230,138,0.75)]"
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
                compact
                onClick={() => setSelected(leaf)}
              />
            ))}
          </div>
        </section>

        <RosterList
          leaves={leaves.slice(midpoint)}
          title="毕业生名单（二）"
          onSelect={setSelected}
        />
      </div>

      <StudentDialog
        leaf={selected}
        level={2}
        onClose={() => setSelected(null)}
      />
    </main>
  )
}
