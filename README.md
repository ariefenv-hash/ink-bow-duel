# 墨弓对决 · 水墨火柴人射箭

本仓库是公开小游戏的**静态离线镜像**，用于 GitHub Pages 托管。

- 原始地址：`https://y1tku8rpcaw1-d.space-z.ai/`
- Pages 地址：https://ariefenv-hash.github.io/ink-bow-duel/
- 抓取方式：`.github/workflows/mirror.yml` 内用 `.github/scripts/mirror_site.py`
  递归下载入口页与同源资源，改写相对引用后推送到 `gh-pages` 分支根目录。
- 清单：`_mirror.json`（记录每个文件的来源、字节数、sha256，以及未能本地化的外链）。

> 游戏本身完全离线运行、不依赖本仓库以外的服务。若原链接带有 `sharecode`
> 且游戏会读取该参数，可在 Pages 地址后自行附加 `?sharecode=...`。
> 仓库内不含任何第三方凭据。

重新抓取：在 Actions 里手动运行 **Mirror public game site** 即可。

## 主题层（贯穿实验田 M3 真源）

镜像一律按 AOSP `android-17.0.0_r1` 为基准，官方 Web 版仅作旁证。主题层随 `main` 版本化，
抓取脚本在每次生成 `site/` 后自动注入（见 `mirror_site.py` 的 `inject_theme()`），
因此**重新抓取不会冲掉主题功能**。

| 文件 | 来源 |
|---|---|
| `theme/m3e-core.js` | `md3e-try` 的 `drop-in/aosp/dynamicColor.ts` + `monetStyleSpec.ts`（HCT / 10 变体 / A17 ThemePicker 四色预览），编译为 IIFE 全局 `M3ECore` |
| `theme/inkbow-theme.js` | 面板与贯穿层；图片取色链路取自 `sandtrix-vite` 的 `src/theme/imagePalette.ts` |
| `favicon.svg` | 本地水墨弓矢图标，替代原外链 `z-cdn.chatglm.cn` |

用法：页面左下「◐ 主题」打开面板。

- **配色方案**：10 个 MCU 变体（柔和/鲜活/表现/清冽/单色/彩虹/保真/内容/果盘/CMF）；另有「恢复默认」动作按钮复位默认配置色
- **明暗**：跟随系统 / 浅色 / 深色
- **从图片取色**：点选或拖入图片，仅本地 canvas 解析（72×72 降采样、HSV 量化直方图打分），
  产出候选种子；点任意种子即以 HCT 派生整套 M3 角色，不上传任何图片
- **三色拼盘预览**：A17 `ColorOptionIconView` 四象限，`c0==c1` 合并上半圆，逐值取自 `buildSchemePreviewColors`
- **默认配置色 = A 组「月白黛青」**：默认种子鸦青 `#334A4D` + 柔和方案 + 跟随系统。
  它**只是默认值，不是锁定的静态色板**：所有角色一律由 `buildM3Theme(seed, variant, dark)`
  真源管线派生；上传图片 / 选变体 / 切明暗直接改 `seed·variant·light`，换啥是啥，不回落默认。
  旧版 `mode:'ink'` 的静态色板开关已移除，旧 `localStorage` 里的该字段自动忽略。
- 派生角色映射到 iframe 内 12 个水墨 CSS 变量（墨分五色 / 宣纸 / 朱砂 / 藤黄 / 竹青），
  并覆盖原作硬编码的暖米白整屏底 / 卡片 / 页脚 / 壳页全屏按钮；壳页背景、`theme-color`
  与主题面板外壳全用同一套派生 tokens。偏好存 `localStorage`

## 质量检查与修复

- 本地化外链 favicon，`_mirror.json` 的 `external` 归零（原先 5 条中 4 条是 RSC 载荷里的 URL 样例文本，抓取器已加扩展名过滤）
- 壳页 `lang="en"` → `zh-CN`；补 `meta[name=theme-color]` 并随主题更新
- 主题面板扁平态：无渐变、无重阴影，键盘焦点环与 `aria-pressed` 齐备
- 去奶油：原作 `#f2ecdc / #e9e1cf / #d8d0bc` 暖米白铺满全屏读成奶油色。
  默认种子经 HCT 派生出 `surfaceContainerLow #EFF5F5` / `surfaceContainer #E9EFF0` /
  `onSurface #171D1D`，正落在月白/霜色/玄灰的冷青白区间；硬编码渐变由同一套角色覆盖
- 原 24 个镜像文件与 2.4MB 单文件游戏本体**一字未动**，主题层全部是加法

## 镜像状态

- GitHub Pages 已启用：<https://ariefenv-hash.github.io/ink-bow-duel/>
- 本地化内容：24 个文件（壳页 + iframe 内单文件游戏本体 + Next.js 静态资源与字体）+ 3 个主题层文件；零同源资源缺失。
- 源站子资源需要带原链接的 `sharecode` 才不会 403，抓取器已自动附加，
  因此镜像里不再依赖任何联网参数即可离线运行。
- `gh-pages` 根目录含 `.nojekyll`，避免 Jekyll 忽略 `_next/` 等下划线目录。
- 验证：无头 Chromium 载入镜像，资源全部命中、零未捕获异常；
  无头环境没有 WebGL 时 3D 画面会提示换浏览器，手机/桌面真机正常。

## 设置融合（2026-12-19 阶段 5）

此前主题层是**外挂式 iframe override**：只注入 12 个水墨变量与 `ib-theme-override`
覆盖规则，游戏原有设置（音量 / 静音 / 画质 / 横屏）散在游戏内，主题面板独立 `ib-*` 体系，
两套 `localStorage` 键互不往来。现通过 `theme/inkbow-theme.js` 的「游戏设置」分区融合：

- **一处可见**：面板内收纳音量（－/值/＋）、画质四档（流畅/均衡/高清/极致）、静音、横屏，
  状态一律读游戏 DOM / 游戏的 `mogong_*` 键，面板不另存一份。
- **代理驱动**：只向 iframe 内原有控件发 `input` / `change` / `click` 事件
  （`#volRange` / `#btnMute` / `#perfBtn` / `#rotBtn`）；游戏侧存档、音效引擎、
  `setPerf` / `applyRot` 重绘逻辑完全不碰。画质按 `PERFS` 原序补差次点击直达目标档。
- **双向同步**：iframe 与壳页同源，游戏写 `mogong_*` 会在壳页触发 `storage` 事件，
  面板打开时自动重读游戏态；换主题只改 `inkbow-theme-prefs-v1`，游戏 4 键一字不动。
- **守住既有口径**：不引入 M3 switch / slider 组件（「墨弓例外」仍成立），全部复用 `ib-chip`；
  不新增存储键、不改 2.4MB 游戏本体与 24 个镜像文件；面板 foot 仍是单项说明，无 `·` 罗列。
- `mirror_site.py` 的 `inject_theme()` 从本仓 `theme/` 目录注入主题层，
  故 main 源与 `site/theme/` 副本须同步修改，否则下次自动重抓会覆盖融合层。

验收：`check_inkbow_fusion.py` 21 项（检查）+ `check_inkbow_fused.py` 50 项（落地）ALL PASS，
既有 `inkbow/check.py` 80 项与跨仓回归不回退。
