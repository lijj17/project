'use server'

import { getServerEnv } from '@/lib/cf-env'
import { db } from '@/lib/db'
import { appConfig } from '@/lib/db/schema'
import { inArray, sql } from 'drizzle-orm'

export type TreeConfig = {
  treeName: string
  treeBackground: string
  showStats: boolean
  showRoster: boolean
  showFields: boolean
  leafEpoch: number
}

const DEFAULTS: TreeConfig = {
  treeName: '卓越工程师成长之树',
  treeBackground: '',
  showStats: true,
  showRoster: false,
  showFields: false,
  leafEpoch: 1,
}

const CONFIG_KEYS = [
  'tree_name',
  'tree_background',
  'show_stats',
  'show_roster',
  'show_fields',
  'leaf_epoch',
]

function getPasscode() {
  return getServerEnv('ADMIN_PASSCODE') || 'admin888'
}

async function assertAuthed(passcode: string) {
  if (passcode !== getPasscode()) throw new Error('口令错误，无权操作')
}

export async function getTreeConfig(): Promise<TreeConfig> {
  const rows = await db
    .select()
    .from(appConfig)
    .where(inArray(appConfig.key, CONFIG_KEYS))

  const map = new Map(rows.map((r) => [r.key, r.value ?? '']))
  const bool = (key: string, fallback: boolean) => {
    const v = map.get(key)
    if (v == null || v === '') return fallback
    return v === '1' || v.toLowerCase() === 'true'
  }
  return {
    treeName: map.get('tree_name') || DEFAULTS.treeName,
    treeBackground: map.get('tree_background') || DEFAULTS.treeBackground,
    showStats: bool('show_stats', DEFAULTS.showStats),
    showRoster: bool('show_roster', DEFAULTS.showRoster),
    showFields: bool('show_fields', DEFAULTS.showFields),
    leafEpoch: Number(map.get('leaf_epoch') || DEFAULTS.leafEpoch) || 1,
  }
}

async function setConfig(key: string, value: string) {
  await db
    .insert(appConfig)
    .values({ key, value })
    .onConflictDoUpdate({
      target: appConfig.key,
      set: { value, updatedAt: sql`now()` },
    })
}

export async function updateTreeName(passcode: string, name: string) {
  await assertAuthed(passcode)
  const trimmed = name.trim()
  if (!trimmed) return { ok: false as const, error: '名称不能为空' }
  await setConfig('tree_name', trimmed)
  return { ok: true as const }
}

export async function updateTreeBackground(passcode: string, url: string) {
  await assertAuthed(passcode)
  await setConfig('tree_background', url.trim())
  return { ok: true as const }
}

export type DisplayOptions = {
  showStats: boolean
  showRoster: boolean
  showFields: boolean
}

export async function updateDisplayOptions(
  passcode: string,
  options: DisplayOptions,
) {
  await assertAuthed(passcode)
  await Promise.all([
    setConfig('show_stats', options.showStats ? '1' : '0'),
    setConfig('show_roster', options.showRoster ? '1' : '0'),
    setConfig('show_fields', options.showFields ? '1' : '0'),
  ])
  return { ok: true as const }
}

// 每次清空签名时递增，大屏据此清空本地树叶并重置轮询游标
export async function bumpLeafEpoch() {
  const current = await getTreeConfig()
  await setConfig('leaf_epoch', String(current.leafEpoch + 1))
}
