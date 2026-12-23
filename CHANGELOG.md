# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 风格记录主要变更。

## [2.4.3] - 2026-12-23

### 新增
- 弹窗重构为 **控制台 / MCP 与配置** 双标签页界面，新增品牌图标、线性按钮图标、放行/续跑细分统计与系统深浅色模式（`prefers-color-scheme: dark`）自动适配。
- 新增 **中文 / English 双语一键切换**（自动识别浏览器默认语言并持久化保存至本地），同步支持一键安装 Skill 的页面提示双语化，并新增英文版文档 `README.en.md`。
- 新增 **MCP 快捷接入** 能力：支持保存连接器名称、Skill 触发词（默认 `/auto-continue`）与公网 MCP 地址，支持按目标域名按需授权的只读连通探测（`optional_host_permissions`）、一键填入触发词、一键填入只读连通性自检指令以及新会话自动填入。
- 升级内置 `auto-continue` 协作协议（`extension/skills/SKILL.md` 与 `skills/SKILL.md`），新增 **Project Rules First** 章节，使 Gemini Web 操作本地项目时自动优先发现并遵循 `AGENTS.md` / `CLAUDE.md` / `GEMINI.md` / `.claude/rules/` 等项目规范、规则优先级冲突停机及交付前校验门禁。

### 优化与变更
- 清理仓库中自建的 `mcp/` 目录与相关忽略项，项目聚焦为轻量纯前端 Chrome 扩展与通用开源协作协议，全面推荐搭配开源本地服务端（如 WebAI2PC）使用。
- 优化 **填入触发词 + MCP** 交互：输入框已有单/多行草稿时不再拦截，改为在开头保留原内容并安全前置插入或智能补齐去重；同时将扩展图标（`16 / 48 / 128`）更新为纯透明空白底图并放大主体占比。
- 同步更新 `README.md` / `README.en.md` 版本号、触发词写法（`/auto-continue`）、弹窗说明、权限清单与项目规范协作指引，并同步 `popup.js` 中的 `FALLBACK_SKILL` 兜底内容。

## [2.3.2] - 2026-12-22

### 新增
- 内置通用开源协议 `extension/skills/SKILL.md` 并新增 **一键安装 Skill** 能力，自动解析 YAML 元数据并填写 Gemini Skills 创建表单的 `Name` / `Description` / `Instructions` 三栏，同时自动复制完整内容到剪贴板兜底。
- 自动识别当前标签页的 Google 多账号前缀（如 `/u/0/`、`/u/1/`），避免安装 Skill 时打开错误账号。

## [2.2.0] - 2026-12-22

### 新增
- 新增浅色暖瓷风格中文弹窗界面，集成实时状态胶囊、主开关联动卡片、双列参数配置与一体化运行统计面板。
- 支持一键复制诊断快照（`复制诊断`），便于快速定位页面 DOM 结构、网络流状态与续跑判定细节。
- 支持后台标签页防休眠与自动防丢弃（通过 Offscreen Worker + `autoDiscardable: false`），无需 Chrome Debugger API 或调试横幅。
- 随仓附带通用协作规范 `skills/SKILL.md`，对齐本地 MCP 分批执行与 `[AUTO_CONTINUE]` 续跑协议。

### 优化与变更
- 精简为 **`smart` 单模式**：统一识别末尾 `[AUTO_CONTINUE]` 显式标记与续跑短语，并在命中“全部批次已完成”等终态短语时自动停机；移除冗余的 `marker` / `always` 模式及独立开关。
- 优化面向用户的页面状态文案，隐藏内部调试标识（底层信息保留于诊断快照中）。
- 支持 Shadow DOM 穿透、框架无关的回复区与发送按钮定位（同时兼容中/英文 Gemini 网页界面），并在输入框存在未发送草稿时自动跳过续跑。
- 支持扩展重载或标签页异常时的自愈重注入机制。
