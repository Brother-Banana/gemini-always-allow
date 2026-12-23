<div align="center">

<img src="extension/icons/logo.png" alt="Gemini Always Allow" width="112" />

# Gemini Always Allow

**Google Gemini Web + 自定义 MCP 工具的免值守自动化助手**

自动放行受信任工具权限卡片 · Smart 智能分批续跑 · MCP 快捷接入与探测 · 一键安装 `auto-continue` 项目规范协议

**简体中文** · [English](./README.en.md)

[核心亮点](#核心亮点) · [快速安装](#快速安装1-分钟) · [快速上手](#快速上手3-步开启免值守协作) · [项目规范遵循](#让网页端遵循你的项目规范) · [弹窗与机制](#弹窗界面与工作机制) · [隐私与安全](#隐私与安全) · [目录结构](#仓库目录结构) · [更新日志](./CHANGELOG.md)

`Manifest V3` · `100% 本地运行` · `零遥测` · `MIT License`

<br />

<img src="docs/images/popup-zh.png" alt="Gemini Always Allow 弹窗界面预览：控制台与 MCP 配置" width="760" />

</div>

---

## 核心亮点

在 Gemini Web 中通过自定义 MCP 执行多步代码修改、排障或文档处理时，本扩展以纯本地、带多重护栏的方式消除手动守屏与规范缺失痛点：

* **受信任工具自动放行**：穿透 Shadow DOM 适配中/英文界面，优先点击 **始终允许 / Always allow**，严格过滤取消、拒绝、删除等负向按钮。
* **Smart 智能续跑与终态停机**：识别回复末尾 `[AUTO_CONTINUE]` 与续跑提示自动推进，命中终态短语立即停机，内置草稿避让、频率限流与连跑上限。
* **MCP 快捷接入与按需探测**：一键前置填入 `触发词 + 连接器`（已有草稿无损保留）、一键填入只读自检指令、支持新空白会话自动填入与单域名只读探测。
* **一键安装项目规范协议**：内置 [`extension/skills/SKILL.md`](./extension/skills/SKILL.md)，点击即自动填表安装 `auto-continue` Skill（兼容 `/u/0/` 多账号前缀与剪贴板兜底），让网页端自动遵循本地仓库规则。
* **无横幅后台保活与双语适配**：通过 MAIN-world 脚本与 Offscreen Worker 保持后台标签页持续执行，无需调试器权限；双标签弹窗支持系统深浅色与 **中文 / EN** 一键切换。

---

## 快速安装（1 分钟）

### 方式一：从 Releases 安装（推荐）

1. 前往本仓库 **Releases** 页面下载最新压缩包（`gemini-always-allow-v*.zip`）并解压到本地目录。
2. 在 Chrome（或 Edge）地址栏打开 `chrome://extensions/`，开启右上角 **开发者模式（Developer mode）**。
3. 点击 **加载已解压的扩展程序（Load unpacked）**，选择包含 `manifest.json` 的解压目录。
4. 打开或刷新 `https://gemini.google.com/`，点击工具栏扩展图标，确认右上角状态徽章显示 **已启用**。

### 方式二：从源码目录加载（开发者模式）

1. 克隆本仓库到本地。
2. 打开 `chrome://extensions/` → 开启 **开发者模式** → 点击 **加载已解压的扩展程序** → 选择仓库内的 `extension/` 目录。
3. 刷新已打开的 Gemini 标签页即可生效。

> 后续拉取更新后，在 `chrome://extensions/` 点击 **重新加载** 并刷新 Gemini 标签页即可。

---

## 快速上手（3 步开启免值守协作）

> **前置条件**：本扩展聚焦于 **Gemini Web 网页端自动化与协作协议**，可配合任意已接入 Gemini 的自定义 MCP 服务端使用。如果你还没有本地 MCP 服务端，推荐搭配开源项目 **[cosmosomo/WebAI2PC](https://github.com/cosmosomo/WebAI2PC)**（提供本地控制台、目录级权限护栏与公网 HTTPS 入口；其部署与在 Gemini 中添加 Custom MCP 连接器的步骤请参阅上游文档）。

### 第 1 步：配置 MCP 快捷信息并验证连通性

1. 点击浏览器工具栏的 `Gemini Always Allow` 图标，切换到 **MCP 与配置** 标签页。
2. 填写你在 Gemini 中配置的 **MCP 连接器名称**（如 `Local Pc Mcp`）、**触发词（Skill）**（默认 `/auto-continue`）与 **探测地址**（可选）。
3. 点击 **探测**，确认公网入口返回 `在线` 或 `可达`（可选开启 **新空白会话自动填入触发词 + MCP**）。
4. 切回 **控制台**，点击 **连通自检** 并手动发送，验证工具卡片能正常弹出并自动放行。

### 第 2 步：一键安装 `auto-continue` Skill

1. 停留在目标 Google 账号的 `https://gemini.google.com/` 标签页。
2. 打开扩展弹窗，在 **控制台** 标签页的快捷操作区点击 **一键安装 Skill**。
3. 扩展将自动打开 Gemini Skills 创建页并填入内置 `extension/skills/SKILL.md` 的 `Name` / `Description` / `Instructions` 三栏内容，完成后右上角提示 **「Skill 安装完成」**。
4. *手动兜底*：点击按钮时完整内容已同步复制到剪贴板；如遇网页改版未自动提交，可进入 Gemini 左侧栏 **Customize → Skills → Create**，直接上传 `extension/skills/SKILL.md` 保存。

### 第 3 步：运行多批次任务并验证闭环

确认弹窗顶部 **自动化运行中** 主开关为开启状态，在对话中输入需求后点击 **填入触发词 + MCP**（或直接发送下方测试指令，将 `Local Pc Mcp` 替换为你的连接器名称）：

```text
/auto-continue 请用 Local Pc Mcp 分 2 批检查当前工作区根目录的 README 文件：第 1 批先读取前 30 行并汇报进度，末尾输出 [AUTO_CONTINUE]；第 2 批再总结全文并结束任务。
```

验证以下 4 项自动完成：
* [ ] 弹出工具授权卡片时自动点击放行，无需人工干预。
* [ ] 第 1 批回复末尾独占一行输出 `[AUTO_CONTINUE]`，约 1.5–3 秒后自动发送续跑指令（默认 `继续`）。
* [ ] 第 2 批回复收尾写出 **「全部批次已完成」**（或 `All tasks are complete`），扩展自动停机。
* [ ] 弹窗 **累计动作**（已放行 / 已续跑）、**连跑轮数** 与 **最近动作** 实时刷新。

---

## 让网页端遵循你的项目规范

在本地 IDE / CLI Agent（如 Claude Code、Codex、Cursor、Antigravity）中，Agent 会自动加载仓库内的规则文件；而浏览器里的 Gemini Web 默认感知不到这些约定。

本扩展内置的 **`auto-continue` Skill**（[`extension/skills/SKILL.md`](./extension/skills/SKILL.md)）内置了 **Project Rules First** 强制协议，将仓库规范无缝带入网页端：

1. **自动发现常见规范文件**：改动任何代码或执行命令前，模型优先调用 MCP 规则加载接口（若服务端支持），或按顺序扫描读取目标模块与仓库根目录下的：
   * `AGENTS.md` / `CLAUDE.md` / `GEMINI.md`
   * `.claude/rules/*.md` / `.cursor/rules/*` / `.github/copilot-instructions.md`
   * `CONTRIBUTING.md` 及仓库本地技能目录（`.claude/skills/`、`.agents/skills/`）
2. **明确的规则优先级与冲突停机**：严格遵循 `当前对话用户指令 > 子目录就近规范 > 仓库根规范 > auto-continue 通用协议`；一旦需求与硬性护栏（如禁改目录、分支要求、必跑测试、高危删除）冲突，模型**立即停机等待你确认**，不会输出 `[AUTO_CONTINUE]` 强行推进。
3. **首轮锚定 + 交付前校验门禁**：首个批次简短锚定已加载规范与关键约束防止长对话漂移；宣布完成前按规范运行最小必要校验（语法检查 / typecheck / lint / 单元测试）。

---

## 弹窗界面与工作机制

### 弹窗控件与默认参数

| 视图 | 控件 / 参数 | 默认值 | 说明 |
|:--- |:--- |:--- |:--- |
| **控制台** | **主开关（自动化运行中）** | 开启 | 统一控制工具卡片放行、Smart 续跑与后台标签页防休眠 |
| **控制台** | **统计与状态卡片** | `0 / 30 轮` | 实时展示累计动作、已放行 / 已续跑、连跑进度条、最近动作与页面状态 |
| **控制台** | **MCP 快捷入口** | — | 显示当前连接器与探测状态（点击直达配置）；提供 `填入触发词 + MCP`（无损保留已有草稿并前置补齐）与 `连通自检` |
| **控制台** | **快捷操作区** | — | `立即扫描`（支持自愈重注入）、`重置连跑`、`一键安装 Skill`（自动填表 + 剪贴板兜底） |
| **MCP 与配置** | **连接器 / 触发词 / 探测地址** | 触发词 `/auto-continue` | 保存常用连接器与地址，支持单域名按需 GET `探测`，可开关 `新空白会话自动填入` |
| **MCP 与配置** | **自动续跑策略与诊断** | `30 轮` / `继续` | 自定义最大连跑上限（10 / 30 / 50 / 100 轮，达 70% 预警）与续跑指令；底部提供 `复制诊断` 导出脱敏 JSON |

### Smart 续跑与安全护栏机制

| 机制 | 工作规则 |
|:--- |:--- |
| **显式续跑标记** | 检测回复末尾最后 450 字且最后 6 行非空文本中独占一行的 `[AUTO_CONTINUE]`，以及常见的尾部续跑提示短语 |
| **终态自动停机** | 命中 `全部已完成` / `全部批次已完成` / `所有任务已完成` / `All tasks are complete` 等短语立即停机，防止死循环 |
| **草稿避让保护** | 自动续跑与「新空白会话自动填入」检测到输入框已有用户草稿时自动跳过；手动点击 `填入触发词 + MCP` 则保留草稿并前置补齐 |
| **频率与轮数限流** | 内置 `1500ms` 回复稳定等待、`3000ms` 最小发送间隔、`25 次/分` 点击限流与最大连跑轮数上限 |
| **后台持续运行** | 开启主开关时自动设置标签页 `autoDiscardable: false` 并通过 Offscreen Worker 定时巡检，切标签或最小化仍可运行 |

完整协作协议与人工介入红线见 [`extension/skills/SKILL.md`](./extension/skills/SKILL.md)。

---

## 隐私与安全

* **100% 本地运行**：内容脚本仅注入 `https://gemini.google.com/` 页面，无任何后台数据回传。
* **零数据收集**：无遥测、无埋点、无第三方服务器；所有配置、语言偏好与计数仅存储在本地 `chrome.storage.local`。
* **探测权限按需授予**：`optional_host_permissions` 默认未授权；仅当你填写公网 MCP 地址并点击 **探测** 时，才向浏览器请求该单个域名的只读 GET 连通检查权限。

> **安全边界提示**：本扩展会自动点击工具授权卡片并发送续跑文本，请仅在**受信任且已配置目录权限护栏的 MCP 环境**下开启；请勿在不可逆删除、生产发布或含不可信外部提示词的场景中无人值守运行。

### Chrome 扩展权限清单

| 权限项 | 用途说明 |
|:--- |:--- |
| `storage` | 本地保存开关状态、续跑参数、MCP 快捷配置、语言偏好与运行统计 |
| `alarms` | 周期性唤醒 Service Worker，防止后台长任务期间中断 |
| `tabs` | 定位 Gemini 标签页、识别多账号前缀，并设置 `autoDiscardable: false` 防系统回收 |
| `offscreen` | 运行轻量 Offscreen Worker 驱动后台定时巡检，无需调试器权限与调试横幅 |
| `scripting` | 在主世界安全执行输入/发送、自动填写 Skill 表单及扩展重载后的自愈重注入 |
| `host_permissions` (`gemini.google.com`) | 严格限定内容脚本仅在 Gemini 网页端运行 |
| `optional_host_permissions` (`https://*/*`, `http://*/*`) | 默认不启用；仅在用户主动点击「探测」时向目标单个域名申请只读连通探测权限 |

---

## 仓库目录结构

```text
gemini-always-allow/
├── README.md                        # 中文文档
├── README.en.md                     # English documentation
├── CHANGELOG.md                     # 版本更新日志
├── LICENSE                          # MIT 开源协议
├── docs/images/                     # README 弹窗界面展示图（popup-zh.png / popup-en.png）
├── .github/
│   ├── ISSUE_TEMPLATE/bug_report.md # 问题反馈模板
│   └── workflows/release.yml        # 自动校验（JS / manifest / 图标 / Skill）与 Releases 打包工作流
└── extension/                       # Chrome 扩展本体（开发者模式直接加载此目录）
    ├── manifest.json                # 扩展清单（Manifest V3）
    ├── background.js                # 后台保活、主世界发送与 Skill 一键安装
    ├── content.js                   # 工具卡片放行、Smart 续跑判定、快捷填入与诊断采集
    ├── keep-awake.js                # 标签页防休眠辅助
    ├── offscreen.html / .js / -worker.js
    ├── popup.html / popup.js        # 双标签双语弹窗、MCP 探测与内置 SKILL.md 解析
    ├── skills/SKILL.md              # 内置 auto-continue 项目规范与续跑协议（唯一真源）
    └── icons/                       # 扩展透明图标（16 / 48 / 128 与 README 512px Logo）
```

---

## 开源协议与致谢

* **开源协议**：本项目基于 **[MIT License](./LICENSE)** 开源。
* **推荐搭配**：可配合任意符合 MCP 规范的本地服务端使用，推荐开源本地服务端 **[cosmosomo/WebAI2PC](https://github.com/cosmosomo/WebAI2PC)**。
