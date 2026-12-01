import { defineCloudflareConfig } from '@opennextjs/cloudflare'

// 该项目没有使用 ISR/增量缓存（大屏走实时轮询），因此不挂载 R2 缓存绑定。
// 如需开启ISR缓存，可在 Cloudflare 创建 R2 bucket 后追加：
// import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache'
// export default defineCloudflareConfig({ incrementalCache: r2IncrementalCache })
export default defineCloudflareConfig({})
