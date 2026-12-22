# 源迹 YUANJI

「源迹」是面向粉丝旅行的非官方课程原型。地图、攻略和路线一同使用，个人收藏、打卡与行程保存在浏览器。示例地点均为虚构，坐标仅用于模拟。

## 本地演示

使用 Node.js 22 或更高版本，在项目目录执行：

```bash
npm install
npm run dev
```

打开终端显示的本地地址。也可使用 `pnpm install` 和 `pnpm dev`。执行 `npm test` 验证数据与路线算法，执行 `npm run build` 生成 `dist`，再执行 `npm run preview` 预览。

建议演示顺序：在地图选择重庆及分类，打开一个地点并收藏、打卡，再从精选攻略导入重庆路线。改变出发时间、交通方式和必去选择后生成路线，查看未安排原因和距离比较，调整顺序、保存并导出，最后回到我的足迹验证记录。

## 文件结构

- `src/App.vue` 页面、业务状态和个人记录
- `src/MapView.vue` 可拖动缩放的示意地图
- `src/planner.js` 时间窗约束和路线估算
- `public/data` 地点、攻略、城市 JSON
- `scripts/demo.mjs` 演示数据生成器
- `tests/planner.test.js` 数据和算法测试
- `docs` 选题说明和系统价值分析

## 数据维护与部署

在 `public/data/places.json` 中维护稳定的 ID、坐标、来源链接、来源时间、核实状态和更新时间。新增点位时先核对公开历史出处和到访条件。示例数据设置 `isMock: true`；真实资料经核对后再修改标记和导航状态。攻略使用地点 ID，可调整日程数组；城市中心在 `cities.json` 中维护。编辑真实数据后不要再运行 `scripts/demo.mjs`，它会重写三个数据文件。

在自己的 GitHub 仓库提交项目，默认分支设为 `main`，在 Settings → Pages 中选择 GitHub Actions。推送到 main 后工作流会测试、构建并发布。相对资源路径和 Hash 导航支持项目子目录。公开部署由项目作者授权后完成。

个人数据可在“我的足迹”中备份及恢复。备份包含用户填写的备注，分享前应检查内容。问卷地址可通过 `VITE_FEEDBACK_URL` 配置。原型默认没有追踪服务，未来可在 `src/main.js` 按授权接入汇总统计。

## 原型边界

通过本地服务或已托管网站使用时默认加载 OpenStreetMap 真实街道路网，支持平移、缩放和模拟地点叠加。加载异常会降级为示意底图，可点“重试真实地图”。直接双击离线 HTML 时使用示意底图。可用 VITE_MAP_TILE_URL 配置兼容 XYZ 的瓦片服务（替换服务时同步更新地图署名）；配置高德浏览器 Key 后可另外切换高德。路线按坐标距离、交通系数和速度估算。真实道路耗时、拥堵、交通换乘、跨午夜营业和返程均未建模。路线搜索是启发式方法。实地出行请重新核对真实地点和导航。

## 直接打开离线演示

双击 `源迹离线演示.html`，无需安装依赖或连接网络。浏览器对本地文件的存储、剪贴板权限可能有差异，需要稳定持久化时使用本地服务。源码修改后运行 `npm run build` 和 `node scripts/offline.mjs` 即可重新生成单文件。


## 旅行封面与照片

`public/images` 中的城市意象图由 ImageGen 为这个原型生成，作为旅行封面使用。原始物料和实景照支持在现有 JSON 记录内补充授权内容，可选字段为 `sameStyle.sourceImage`、`imageSource` 和 `sameStyle.bestTime`，原有记录可直接使用。个人照片在浏览器内缩小后随打卡存储和备份。

## 地图浏览与出处维护

同款地图支持按地点、行政区或作品标题搜索。点选地图标记或列表项，会在当前页面打开地点预览，可直接收藏、用“我来过”打卡或加入行程。手机端可展开地图下方的地点列表。路线时间轴和地图使用相同的站点编号，虚线及路段耗时为估算。

真实地点可选填 `locationPrecision`（`precise`、`area` 或 `pending`），低精度和待核实地点显示相应提示。通过核实且具备有效坐标的精确地点可以打开高德导航。可用 `sameStyle.sourceTimestamp`（例如 `09:42`）和 `sameStyle.sourceTimestampUrl`（发布平台提供的公开时间点链接）填写视频出处。没有时间点链接时可填写公开原片链接 `sameStyle.sourceUrl`。


## 重庆地点资料

重庆主地图使用用户提供的 28 条记录，保留 A/B/C 原始资料分级、核实说明和公开出处。新版提供了 17 个 GCJ-02 坐标，条目保留高德的坐标来源，OpenStreetMap 显示和路线估算时转换为 WGS84。区域标记指向街区、车站或地标，精确机位以条目说明为准。缺坐标的地点可以在列表和详情中查看，路线生成时会列为暂未安排。部分地点仅保留为历史资料。原重庆模拟点位仍支持旧攻略、收藏和行程，日常浏览默认显示导入资料。营业时间和价格在有来源数据时显示为参考。

重新导入可运行 `node scripts/import-places.mjs "你的重庆地点文件.json" - scripts/chongqing-address-updates.json`，再构建网站和离线演示。


北京、天津各使用用户整理的 5 条资料；天津已加入首页、地图和行程城市选项。可用同一导入脚本更新这两个城市。缺少展示许可的原图保留出处页面链接。



两条带用户微博截图线索的地点支持在详情中选择本地照片。选择的截图按地点 ID 保存在当前浏览器，原物料出处和与同款有关的核实说明继续显示。导入重庆新版与补充地址可运行 `node scripts/import-places.mjs "新版重庆资料.json" - scripts/chongqing-address-updates.json`。


## 高德底图

同款地图配置 Web 端 JS API Key 后优先加载高德地图。复制 `.env.example` 为 `.env.local`，填写 `VITE_AMAP_KEY`。本机可填写 `VITE_AMAP_DEV_SECURITY_CODE` 后用 `pnpm run dev` 预览。生产构建使用 `VITE_AMAP_SERVICE_HOST` 指向自行配置的高德安全代理，不要提交密钥。没有凭据时继续加载 OpenStreetMap。

同款地图默认使用 Stadia Maps 的 Alidade Bright，加载失败时回退至 OpenStreetMap。用启动脚本从 127.0.0.1 本地访问可使用 Stadia Maps 的开发免认证额度。公开托管时需在 Stadia Maps 注册站点域名。高德配置后可手动切换。
