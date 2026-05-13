# OrgFlow — 组织 / 工作流可视化 + 目标检查工具

[![Deploy](https://github.com/jaxblack/orgflow/actions/workflows/pages.yml/badge.svg)](https://github.com/jaxblack/orgflow/actions/workflows/pages.yml)
[![Live](https://img.shields.io/badge/live-jaxblack.github.io%2Forgflow-blue)](https://jaxblack.github.io/orgflow/)


把一段中英文混排的「组织结构」或「工作流」文字描述，一键变成 Mermaid 图 + 可勾选的目标清单。
**纯静态站点**，零后端，可直接部署到 GitHub Pages。

## 它能做什么

- **org 模式**：`Parent > Child` 或缩进树 → 渲染成自上而下的组织结构图
- **workflow 模式**：`A -> B -> C` / 编号步骤 → 渲染成左到右的流程图，并自动生成可勾选清单
- **自动模式检测**：根据是否含 `->`、是否有编号、是否有缩进自动选
- **目标 / 步骤勾选**：勾选状态保存在 `localStorage`（按输入文本 hash 隔离）
- **JSON 导入 / 导出**：清单状态可以搬走 / 备份
- **可选 LLM 扩展**：粘贴一段不规范的描述，让 LLM 帮你结构化（key 仅存浏览器，详见下方隐私章节）
- **12 个内置示例**（按分类可筛）: startup / enterprise / team / engineering / marketing / hr / operations / non-profit / academic / hospitality

## 本地运行

```bash
npm install
npm run dev
# 浏览器打开 http://localhost:5173
```

## 部署

推到 `main` 即触发 GitHub Actions 构建并发布到 `https://jaxblack.github.io/orgflow/`。
首次部署需在 repo **Settings → Pages → Source** 选 “GitHub Actions”。

## LLM assist (可选)

点击右上 **🔑 LLM 设置** 弹窗，填：

- Endpoint（默认 `https://api.openai.com/v1/chat/completions`，可改成兼容 OpenAI 的代理）
- Model（默认 `gpt-4o-mini`）
- API Key（`<input type=password>`，仅保存到当前浏览器的 `localStorage`）

然后点 **✨ LLM 扩展** 让模型把粗糙的输入整理成本工具能解析的格式。

## 🔒 隐私

**我永远不会 commit 你的 API key**：

- 仓库 `.gitignore` 屏蔽 `.env`、`.env.*`、`*.key`、`secrets/`，本地任何 dotenv 文件不会进 git。
- 应用从不 `console.log` API key；错误消息里被掩码。
- 唯一会用到 key 的网络请求只发给你自己配置的 LLM endpoint。**不会**发给 GitHub Pages，不会发给本仓库的任何后端（本仓库根本没有后端）。
- 设置面板里的 key 输入框是 `<input type=password>`。

如果想完全离线使用：不点 ✨ LLM 扩展，所有解析 + 渲染 + 清单都跑在浏览器里。

## 内置示例

头部下拉能按 **分类** 筛，选择后只显示该分类下的示例。当前选中的分类会存在 `localStorage` 的 `orgflow:examples:lastCategory` 下。

### org（组织结构）6

| id | category | 描述 |
| --- | --- | --- |
| `org/startup-10p` | startup | 10 人初创团队 |
| `org/zhongxing-keji` | enterprise | 中型科技公司（中文） |
| `org/scrum-team` | team | Scrum 团队 |
| `org/non-profit-50p` | non-profit | 非营利组织 理事会→执行长→项目/筹款/志愿者/财务 |
| `org/restaurant-chain` | hospitality | 餐饮连锁 HQ → Region → Store → FOH/BOH/Cashier |
| `org/research-lab` | academic | 科研实验室 PI → Postdoc → PhD → Master → Undergrad |

### workflow（工作流）6

| id | category | 描述 |
| --- | --- | --- |
| `workflow/release-pipeline` | engineering | 发布流水线 |
| `workflow/onboarding` | hr | 新员工入职（中文） |
| `workflow/incident-response` | operations | 事故响应 |
| `workflow/software-release` | engineering | PRD → Design Review → Implementation → Code Review → QA → Beta → GA → Monitor |
| `workflow/marketing-campaign` | marketing | 营销活动（中文）调研 → 创意 → 预算 → 制作 → 投放 → 复盘 |
| `workflow/recruiting-funnel` | hr | Sourcing → Screen → Phone → Onsite → Offer → Negotiation → BG Check → Onboarding |

## 架构

无后端。纯静态站点，~50 KB JS gzip 后体积（Mermaid 用动态 import 懒加载）。

```
src/
  main.ts        — UI 编排
  parser.ts      — 纯函数解析器（无 DOM）
  render.ts      — Mermaid 懒加载 + 渲染
  checklist.ts   — 清单状态 + localStorage + 导入导出
  llm.ts         — 可选的 BYO-key LLM 客户端
  examples.ts    — 12 个内置示例 + 分类定义
  style.css      — 暗色 dashboard
.github/workflows/pages.yml — 自动部署
```

## License

MIT

## Screenshot

![OrgFlow screenshot](docs/screenshot.png)

*(Add `docs/screenshot.png` after the first GH Pages deploy.)*
