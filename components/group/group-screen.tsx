'use client'

import { Leaf } from '@/components/shared/leaf'
import { StudentDialog } from '@/components/shared/student-dialogs'
import { placeLeaves } from '@/lib/leaf-layout'
import type { DisplayLeaf } from '@/lib/types'
import Link from 'next/link'
import { useState } from 'react'

export function GroupScreen({
  name,
  type,
  leaves,
  total,
  signed,
}: {
  name: string
  type: string
  leaves: DisplayLeaf[]
  total: number
  signed: number
}) {
  const [selected, setSelected] = useState<DisplayLeaf | null>(null)
  const placed = placeLeaves(leaves, 0, false)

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
        <section className="relative flex w-3/5 items-end justify-center p-6">
          <div className="relative aspect-square h-full max-h-[80vh]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/graduation-tree.png"
              alt="分组小树"
              className="absolute inset-0 h-full w-full object-contain opacity-90"
            />
            {placed.map((leaf) => (
              <Leaf
                key={leaf.id}
                leaf={leaf}
                compact
                onClick={() => setSelected(leaf)}
              />
            ))}
          </div>
        </section>

        <aside className="w-2/5 overflow-hidden border-l border-border bg-card/70 p-6 backdrop-blur">
          <p className="mb-4 font-heading text-lg font-bold text-foreground">
            毕业生名单
          </p>
          <div className="h-[calc(100%-3rem)] space-y-2 overflow-auto pr-2">
            {leaves.map((leaf) => (
              <button
                key={leaf.id}
                type="button"
                onClick={() => setSelected(leaf)}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-background/70 p-3 text-left hover:border-primary"
              >
                <span>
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
            {leaves.length === 0 && (
              <p className="text-sm text-muted-foreground">该分组暂无签名记录</p>
            )}
          </div>
        </aside>
      </div>

      <StudentDialog
        leaf={selected}
        level={2}
        onClose={() => setSelected(null)}
      />
    </main>
  )
}
