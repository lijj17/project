/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // pg 在 Workers 下依赖 pg-cloudflare 的 workerd 条件导出；
  // 声明为外部包，让 OpenNext 完整复制该包及其 dist 产物，
  // 避免 esbuild 打包时找不到 pg-cloudflare/dist/index.js。
  serverExternalPackages: ['pg', 'pg-cloudflare'],
}

export default nextConfig

// 让本地 next dev 能读到 Cloudflare bindings / .dev.vars
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare'
initOpenNextCloudflareForDev()
