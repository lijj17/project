'use client'

import type { DisplayLeaf } from '@/lib/types'

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value || '—'}</span>
    </div>
  )
}

export function StudentDialog({
  leaf,
  level,
  onClose,
  onNext,
}: {
  leaf: DisplayLeaf | null
  level: 1 | 2
  onClose: () => void
  onNext?: () => void
}) {
  if (!leaf) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-border bg-card p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-primary">
              {level === 1 ? '毕业生名片' : '毕业生详细档案'}
            </p>
            <h2 className="mt-1 font-heading text-3xl font-bold text-foreground">
              {leaf.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:border-primary hover:text-primary"
          >
            关闭
          </button>
        </div>

        <div className="mb-6 flex h-24 items-center justify-center rounded-xl bg-secondary/60 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={leaf.signatureImage}
            alt={`${leaf.name}的签名`}
            className="h-full max-w-full object-contain"
          />
        </div>

        {level === 1 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Field label="姓名" value={leaf.name} />
            <Field label="学院" value={leaf.college} />
            <Field label="就读起止时间" value={leaf.studyPeriod} />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="姓名" value={leaf.name} />
            <Field label="学院" value={leaf.college} />
            <Field label="就读起止时间" value={leaf.studyPeriod} />
            <Field label="导师" value={leaf.advisor} />
            <Field label="关键领域" value={leaf.keyField || leaf.fieldCategory} />
            <Field label="联培单位" value={leaf.jointUnit} />
            <Field label="就业单位" value={leaf.employer} />
            <Field label="就业单位所在地" value={leaf.employerLocation} />
            <Field label="届别" value={leaf.cohort} />
          </div>
        )}

        {level === 1 && onNext && (
          <div className="mt-8 flex justify-end">
            <button
              type="button"
              onClick={onNext}
              className="rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              查看完整档案
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
