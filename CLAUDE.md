# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概况

个人产品工作区，包含两部分：

- `001.产品PRD（产品经理）/财务管家PRD-V1.0.md` — **产品需求文档（PRD），是本仓库的需求事实来源**。功能是"财务管家"（个人记账 Web App）。
- `001.产品PRD（产品经理）/web/` — 上述 PRD 的 Web 实现（V1.0 MVP，原生 HTML/CSS/JS，零构建、零依赖）。

UI 文案、文档、代码注释均为中文。

## 开发与运行

无构建步骤、无包管理器：直接改文件即可。

```bash
cd "001.产品PRD（产品经理）/web"
python -m http.server 4173    # 然后浏览器打开 http://localhost:4173
```

- 校验 JS 语法：`node --check js/store.js js/charts.js js/app.js`（三个文件逐个检查）
- 无测试框架、无 linter；改完 JS 至少跑一次 `node --check`，涉及数据逻辑时用 node + 桩对象（`global.window` / `global.localStorage`）做冒烟测试
- 图表调色板可用 dataviz 技能的校验器验证：`node scripts/validate_palette.js "<hex,...>" --mode light --surface "#FFF9F5"`

## 架构（web/）

三个 JS 文件按顺序在 index.html 末尾加载，IIFE 模式，全局命名空间 `FKStore` / `FKCharts`：

| 文件 | 职责 |
| --- | --- |
| `js/store.js` | 数据层：localStorage 持久化（key `financekeeper.v1`）、默认分类与账户、月度聚合（`totalsOfMonth` / `categoryBreakdown` / `trendMonths`）、增删改记录并联动账户余额、示例数据 seed |
| `js/charts.js` | SVG 图表：分类占比 → 排序横向条形图；趋势 → 双折线。手绘 SVG（无图表库），内置 tooltip 层 |
| `js/app.js` | UI 逻辑：页面切换（首页/统计/账户/我的）、月度切换、记账编辑器（弹窗）、导出、深色模式 |

设计约定：

- **图表遵循 dataviz 技能规范**：角色色以 CSS 变量声明（`--series-1` / `--series-income` / `--series-expense` 等），不用 PRD 品牌色直接画数据标记（品牌浅色未通过校验，色相族替换为已验证步）；每张图配 hover tooltip + 表格视图；单轴、标记细、留白规范等按技能 six-checks 执行
- **主题**：CSS 变量双套（light/dark），`data-theme` 属性切换；图表重绘在主题变化时触发
- **PRD 优先级约束**：新功能先对照 PRD 的 P0/P1/P2 清单，P2（多账本、多人共享）不应提前实现

## 已知坑

- **`.modal[hidden]`**：任何带 `display:flex/grid` 的容器，若要用 `hidden` 属性隐藏，必须显式写 `[hidden] { display: none }`——display 规则会压过 hidden 的默认隐藏（本项目曾因此"弹窗关不掉"）
- **路径含中文**：shell 命令里引用文件时整个路径加引号；`mv`/`rm` 到被 IDE 监视的目录会报 "Device or resource busy"，改用"复制内容 + 删原目录"
- **localStorage 不可用**（隐私模式/超出配额）时静默降级：数据只在内存，刷新丢失——属预期行为，不要加报错提示
