# 卓越工程师成长之树

毕业典礼现场签名互动系统。一期完成平板签名 + 大屏树叶飞入 + 后台管理；二期扩展为长期运行的主展示页面、全景分布页面与分组页面。

> 线上地址（Cloudflare Workers）：`https://project.1823361219.workers.dev`。数据库使用 Neon 无服务器驱动（`@neondatabase/serverless`），通过 WebSocket 连接，兼容 Workers 运行时。

## 页面

| 路径 | 用途 |
|---|---|
| `/` | 平板端：搜索学号后四位/姓名，触屏手写签名 |
| `/main` | 主展示：詹仁左教授题字、成长之树、树叶名牌、统计/名单/领域开关、全景入口 |
| `/panorama` | 全景：中国地图、世界地图、领域分布森林 |
| `/group` | 分组：按省份/国家/领域查看小树与毕业生名单 |
| `/admin` | 后台：口令登录、树名/背景/展示开关、学生档案与届别维护 |

`/screen` 保留为兼容入口，自动跳转到 `/main`。

## 二期新增能力

- 名牌三级展示：树叶姓名 → 一级弹窗（姓名/学院/就读时间）→ 二级弹窗（导师/关键领域/联培单位/就业单位/所在地等）。
- 树叶“生长”动画：签名先化为一道闪光，再逐渐长出叶片与名字，而不是贴到树冠上。
- 页面过渡：树叶四散汇聚、缩放聚焦、树冠摇曳静止。
- 地图合规：默认使用腾讯位置服务；未配置 Key 时自动降级为无边界的示意图，不引入不合规底图。
- 后台可控制统计、名单、领域统计的显示/隐藏；清空签名会通过 `leaf_epoch` 通知所有大屏同步清空。
- 数据导入：`data/graduates-2026.csv`（122 名毕业生）可由脚本导入。

## 本地运行

```bash
cp .env.example .env.local
# 填写 DATABASE_URL / ADMIN_PASSCODE；如需上传背景图，填写 BLOB_READ_WRITE_TOKEN；地图需要时填写 NEXT_PUBLIC_TMAP_KEY
npm install
npm run dev
```

数据库需按顺序执行建表与二期迁移（空库必须先执行 001）：

```bash
# 用支持 DATABASE_URL 的方式依次执行（例如 node --env-file=.env.local）
db/001_init.sql       # 一期基线建表：students / signatures / app_config
db/002_phase2.sql     # 二期字段、cohorts 表与展示开关默认值
```

再导入名单：

```bash
npm run import:students -- data/graduates-2026.csv
```

> `data/graduates-2026.csv` 含手机号、邮箱等个人信息，已加入 `.gitignore`，请勿提交到公开仓库。生产导入请自行放置该 CSV 后执行脚本。

## 腾讯地图 Key

全景页面的中国/世界地图使用腾讯位置服务。申请地址：<https://lbs.qq.com/dev/console/key/manage>。
取得 Key 后写入 `NEXT_PUBLIC_TMAP_KEY`，并在开放平台配置 Referer 白名单；不要在前端硬编码 Key。未配置时页面仍可正常使用示意图模式。

## 校验

```bash
npm run build
npx tsc --noEmit
```

## Cloudflare Workers 部署

项目已通过 `@opennextjs/cloudflare` 适配 Workers（启用 `nodejs_compat`），Next.js 保持 16.2.6，适配器锁定 1.19.4。

### 方式一：命令行部署（需要本地已登录 Cloudflare）

```bash
npx wrangler login          # 或用 CLOUDFLARE_API_TOKEN 环境变量
npm run deploy              # opennext build + deploy
npm run preview             # 在本地 Workers 运行时预览
```

### 方式二：Workers Builds 关联 GitHub（推荐）

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Workers Builds** → 连接 GitHub，授权并选择 `lijj17/project` 的 `main` 分支。
2. 构建命令填写 `npx opennextjs-cloudflare build`；Workers Builds 会自动部署生成的 `.open-next/worker.js`。
3. 在 Worker 的 **Settings → Variables and Secrets** 中配置：
   - Secret：`DATABASE_URL`、`ADMIN_PASSCODE`；如使用后台背景图上传还需 `BLOB_READ_WRITE_TOKEN`（Vercel Blob store 的 read-write token，代码会从 Workers bindings 读取并显式传给 SDK，不能只依赖 `process.env`。Store 必须创建为 **Public** 访问类型，Private store 不支持 `access: 'public'` 上传）。
   - 构建变量：`NEXT_PUBLIC_TMAP_KEY`（前端变量在构建时内联，必须放在构建环境而非仅运行时 Secret）。
4. 之后每次推送到 `main` 都会自动构建部署。

### 数据库说明

当前代码使用 Neon 直连 TCP（Workers 的 `nodejs_compat` 支持出站 TCP），并已兼容从 Cloudflare bindings 读取环境变量。若现场出现连接不稳定，可在 Cloudflare 创建 Hyperdrive 绑定并将 `DATABASE_URL` 设为 Hyperdrive 连接串，无需改代码。

> 注意：`data/graduates-2026.csv` 含个人信息，不随仓库部署；线上名单需通过数据库导入脚本单独写入。
