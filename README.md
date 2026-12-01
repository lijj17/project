# 卓越工程师成长之树

毕业典礼现场签名互动系统。一期完成平板签名 + 大屏树叶飞入 + 后台管理；二期扩展为长期运行的主展示页面、全景分布页面与分组页面。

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
# 填写 DATABASE_URL / ADMIN_PASSCODE；地图需要时填写 NEXT_PUBLIC_TMAP_KEY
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
