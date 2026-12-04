import { getServerEnv } from '@/lib/cf-env'
import { put } from '@vercel/blob'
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

    // Workers 的 secrets 在 bindings 里，@vercel/blob 只认 process.env，
    // 必须显式传入，否则任何上传都会失败。
    const token = getServerEnv('BLOB_READ_WRITE_TOKEN')
    if (!token) {
      return NextResponse.json(
        { error: '未配置 BLOB_READ_WRITE_TOKEN，无法上传背景图' },
        { status: 500 },
      )
    }

    const ext = file.name.split('.').pop() || 'png'
    // Workers 中直接把 formData 的 File 传给 SDK 可能挂起，先读成 ArrayBuffer。
    const bytes = await file.arrayBuffer()
    const blob = await put(`tree-background-${Date.now()}.${ext}`, bytes, {
      access: 'public',
      contentType: file.type,
      token,
    })

    return NextResponse.json({ url: blob.url })
  } catch (error) {
    console.error('[v0] background upload error:', error)
    const message = error instanceof Error ? error.message : '未知错误'
    return NextResponse.json({ error: `上传失败：${message}` }, { status: 500 })
  }
}
