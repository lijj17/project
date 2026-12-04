import { getServerEnv } from '@/lib/cf-env'
import { type NextRequest, NextResponse } from 'next/server'

function getPasscode() {
  return getServerEnv('ADMIN_PASSCODE') || 'admin888'
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const passcode = formData.get('passcode') as string | null
    const file = formData.get('file') as File | null

    if (passcode !== getPasscode()) {
      return NextResponse.json({ error: '口令错误，无权上传' }, { status: 401 })
    }
    if (!file) {
      return NextResponse.json({ error: '未选择图片' }, { status: 400 })
    }
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: '请上传图片文件' }, { status: 400 })
    }

    const token = getServerEnv('BLOB_READ_WRITE_TOKEN')
    if (!token) {
      return NextResponse.json(
        { error: '未配置 BLOB_READ_WRITE_TOKEN，无法上传背景图' },
        { status: 500 },
      )
    }

    // @vercel/blob 的 put() 在 Cloudflare Workers 运行时里会挂起（实测 120s 无响应），
    // 而 Worker 出站到 Blob API 本身正常。这里改用原生 fetch 直连 Blob API。
    // token 格式为 vercel_blob_rw_<storeId>_<key>，第 4 段即 storeId。
    const storeId = token.split('_')[3] || ''
    const ext = file.name.split('.').pop() || 'png'
    const pathname = `tree-background-${Date.now()}.${ext}`
    const bytes = await file.arrayBuffer()

    const res = await fetch(`https://blob.vercel-storage.com/${pathname}`, {
      method: 'PUT',
      headers: {
        authorization: `Bearer ${token}`,
        'x-api-version': '7',
        'x-vercel-blob-access': 'public',
        'x-vercel-blob-store-id': storeId,
        'x-content-type': file.type,
      },
      body: bytes,
    })

    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300)
      return NextResponse.json(
        { error: `上传失败：Blob API 返回 ${res.status} ${detail}` },
        { status: 500 },
      )
    }

    const data = (await res.json()) as { url?: string }
    if (!data.url) {
      return NextResponse.json({ error: '上传失败：Blob API 未返回图片地址' }, { status: 500 })
    }

    return NextResponse.json({ url: data.url })
  } catch (error) {
    console.error('[v0] background upload error:', error)
    const message = error instanceof Error ? error.message : '未知错误'
    return NextResponse.json({ error: `上传失败：${message}` }, { status: 500 })
  }
}
