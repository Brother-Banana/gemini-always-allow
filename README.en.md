<div align="center">

<img src="extension/icons/logo.png" alt="Gemini Always Allow" width="112" />

# Gemini Always Allow

**Hands-free automation assistant for Google Gemini Web + custom MCP tools**

Auto-approve trusted tool cards · Smart batch auto-continue · MCP quick-insert & probing · One-click `auto-continue` project-rules Skill installer

[简体中文](./README.md) · **English**

[Highlights](#highlights) · [Quick Install](#quick-install-1-minute) · [Quick Start](#quick-start-3-steps) · [Project Rules](#following-local-project-rules-from-gemini-web) · [Popup & Mechanics](#popup-layout--mechanics) · [Privacy & Security](#privacy--security) · [Structure](#repository-structure) · [Changelog](./CHANGELOG.md)

`Manifest V3` · `100% Local` · `Zero Telemetry` · `MIT License`

<br />

<img src="docs/images/popup-en.png" alt="Gemini Always Allow popup preview: Console and MCP & Config tabs" width="760" />

</div>

---

## Highlights

Running multi-step coding, debugging, or local workspace workflows via Custom MCP inside Google Gemini Web no longer requires babysitting the browser or reminding the model about repository conventions:

* **Auto-Approve Trusted Tool Cards**: Penetrates Shadow DOM across English and Chinese Gemini interfaces, prioritizes **Always allow / 始终允许**, and strictly excludes cancel, deny, delete, and close buttons.
* **Smart Auto-Continue & Safe Stop**: Detects standalone `[AUTO_CONTINUE]` markers and trailing continue prompts to advance batches automatically, halting cleanly on terminal completion phrases with draft protection, throttling, and streak caps.
* **MCP Quick-Insert & On-Demand Probing**: Prepends `Trigger + MCP` without overwriting existing drafts, inserts a one-click read-only self-check prompt, optionally pre-fills blank new chats, and probes public endpoints per domain on demand.
* **One-Click Project-Rules Skill Installer**: Bundles [`extension/skills/SKILL.md`](./extension/skills/SKILL.md) and auto-fills Gemini's Skill creation form (preserving `/u/0/` multi-account paths with clipboard fallback) so web chats discover and follow local repo rules.
* **Banner-Free Keep-Awake & Bilingual UI**: Uses MAIN-world injection and an Offscreen Worker to keep background tabs progressing without Chrome Debugger warnings; dual-tab popup adapts to system light/dark mode with instant **EN / 中文** switching.

---

## Quick Install (1 Minute)

### Option 1: Install from Releases (Recommended)

1. Download the latest release zip (`gemini-always-allow-v*.zip`) from this repository's **Releases** page and unzip it locally.
2. Open `chrome://extensions/` in Chrome (or Edge) and enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Open or refresh `https://gemini.google.com/`, click the toolbar extension icon, and confirm the top-right badge shows **Active**.

### Option 2: Load from Source (Developer Mode)

1. Clone this repository locally.
2. Open `chrome://extensions/` → enable **Developer mode** → click **Load unpacked** → select the `extension/` folder inside this repository.
3. Refresh any open Gemini tabs to activate.

> After pulling updates, click **Reload** on `chrome://extensions/` and refresh your Gemini tab.

---

## Quick Start (3 Steps)

> **Prerequisite**: This extension focuses on **Gemini Web automation and model collaboration rules** and works with any Custom MCP server connected to Gemini. If you need a local MCP server, we recommend the open-source **[cosmosomo/WebAI2PC](https://github.com/cosmosomo/WebAI2PC)** (local dashboard, directory permission guardrails, and public HTTPS exposure — see its repo for server deployment and Custom MCP connector setup).

### Step 1: Configure MCP Shortcuts & Verify Reachability

1. Click the `Gemini Always Allow` toolbar icon and switch to **MCP & Config**.
2. Enter your Gemini **MCP Connector Name** (e.g. `Local Pc Mcp`), **Skill Trigger** (default `/auto-continue`), and optional **Probe URL**.
3. Click **Probe** to confirm your endpoint reports **Online** or **Reachable** (optionally toggle **Auto-insert trigger + MCP on blank new chat**).
4. Switch back to **Console**, click **Self-Check**, and send it to confirm tool cards appear and auto-approve smoothly.

### Step 2: One-Click Install the `auto-continue` Skill

1. Stay on your active `https://gemini.google.com/` tab for the target Google account.
2. Open the popup and click **Install Skill** in the Quick Actions area of the **Console** tab.
3. The extension opens Gemini's Skill creation form, fills `Name` / `Description` / `Instructions` from `extension/skills/SKILL.md`, and shows a green **"Skill installed"** toast once saved.
4. *Manual fallback*: The full `SKILL.md` is also copied to your clipboard. If Gemini changes its form layout, open **Customize → Skills → Create** in Gemini's sidebar and upload `extension/skills/SKILL.md` directly.

### Step 3: Run a Multi-Batch Workflow & Verify the Loop

Ensure the master switch (**Automation Active**) is ON, write a prompt and click **Insert Trigger + MCP** (or send the test prompt below, replacing `Local Pc Mcp` with your connector name):

```text
/auto-continue Use Local Pc Mcp to inspect the workspace root README in 2 batches: in Batch 1 read the first 30 lines, report progress, and output [AUTO_CONTINUE] on the last line; in Batch 2 summarize the file and finish.
```

Confirm all 4 steps occur automatically:
* [ ] Tool approval cards are approved without manual clicks.
* [ ] Batch 1 ends with `[AUTO_CONTINUE]` on its own line, and the extension auto-sends your continue prompt after ~1.5–3 seconds.
* [ ] Batch 2 ends with **`All tasks are complete`** (or `全部批次已完成`), and the extension halts cleanly.
* [ ] The popup updates **Total Actions** (Allowed / Continued), **Streak**, and **Last Event** in real time.

---

## Following Local Project Rules from Gemini Web

Local IDE/CLI agents (Claude Code, Codex, Cursor, Antigravity) automatically load repository rule files, whereas browser-based Gemini Web chats do not know your repo conventions by default.

The bundled **`auto-continue` Skill** ([`extension/skills/SKILL.md`](./extension/skills/SKILL.md)) enforces a **Project Rules First** loop right inside Gemini Web:

1. **Discover Rules Before Editing**: Before modifying files or running commands, the model calls the MCP rule-loading endpoint (if supported) or scans the active subdirectory and repository root in order for:
   * `AGENTS.md` / `CLAUDE.md` / `GEMINI.md`
   * `.claude/rules/*.md` / `.cursor/rules/*` / `.github/copilot-instructions.md`
   * `CONTRIBUTING.md` and local domain skills (`.claude/skills/`, `.agents/skills/`)
2. **Clear Precedence & Conflict Halt**: Enforces `Current user message > nearest subdirectory rule > repository root rule > generic auto-continue protocol`. If a task conflicts with a hard project guardrail (protected paths, required branch, mandatory tests, destructive bans), the model **stops and asks you** instead of auto-continuing past it.
3. **First-Checkpoint Anchoring & Verification Gate**: Briefly lists loaded rules and key constraints in the first checkpoint to prevent drift across long sessions, and runs required project verification (syntax check / typecheck / lint / unit tests) before reporting completion.

---

## Popup Layout & Mechanics

### Popup Controls & Defaults

| Tab | Controls / Settings | Default | Notes |
|:--- |:--- |:--- |:--- |
| **Console** | **Master Switch (Automation Active)** | ON | Controls tool auto-approval, smart auto-continue, and background keep-awake |
| **Console** | **Metrics & Status Card** | `0 / 30` | Displays Total Actions (Allowed / Continued), Streak progress bar, Last Event, and Page State |
| **Console** | **MCP Quick Access** | — | Shows saved connector & probe status (click to jump to config); offers `Insert Trigger + MCP` (preserves existing drafts and prepends cleanly) and `Self-Check` |
| **Console** | **Quick Actions** | — | `Scan Now` (with auto-reinject), `Reset Streak`, and `Install Skill` (auto-fill + clipboard fallback) |
| **MCP & Config** | **Connector / Trigger / Probe URL** | Trigger `/auto-continue` | Store connector shortcuts, run per-domain GET `Probe` on demand, toggle `Auto-insert on blank new chat` |
| **MCP & Config** | **Auto-Continue Policy & Diagnostics** | `30` / `Continue` (`继续`) | Customize max streak (10 / 30 / 50 / 100 runs; yellow warning at 70%) and continue prompt; `Copy Diag` exports a sanitized JSON snapshot |

### Smart Continue & Safety Guardrails

| Mechanism | Rule |
|:--- |:--- |
| **Explicit Marker** | Detects standalone `[AUTO_CONTINUE]` within the final 450 characters / 6 non-empty lines of the latest reply, plus common trailing continue prompts |
| **Terminal Auto-Stop** | Halts immediately on `All tasks are complete` / `All batches done` / `全部批次已完成` / `所有任务已完成` to avoid infinite loops |
| **Draft Protection** | Auto-continue and Auto-Insert on Blank New Chat automatically skip when user draft text is present; manual `Insert Trigger + MCP` preserves drafts and prepends |
| **Safety Throttling** | Enforces `1500ms` reply settle delay, `3000ms` min interval between sends, `25/min` click cap, and configurable max streak |
| **Background Execution** | Sets `autoDiscardable: false` and runs Offscreen Worker periodic scans when enabled so minimized or unfocused Gemini tabs keep progressing |

See [`extension/skills/SKILL.md`](./extension/skills/SKILL.md) for the complete trigger specification and stop redlines.

---

## Privacy & Security

* **100% Local Execution**: Content scripts inject exclusively into `https://gemini.google.com/` with zero external telemetry.
* **Zero Data Collection**: No analytics, no tracking, no third-party servers. All preferences, language settings, and counters stay in local `chrome.storage.local`.
* **Opt-In Probe Permissions**: `optional_host_permissions` is ungranted by default. Only when you enter a public MCP URL and explicitly click **Probe** does the extension request single-domain access for a read-only GET reachability check.

> **Security Notice**: Because this extension automatically approves tool cards and sends continuation messages, use it only with **trusted MCP servers configured with directory permission guardrails**. Do not leave it running unattended for irreversible deletions, production deployments, or untrusted prompts.

### Chrome Extension Permissions

| Permission | Purpose |
|:--- |:--- |
| `storage` | Store toggle state, continue settings, MCP shortcuts, language preference, and counters locally |
| `alarms` | Wake the Service Worker periodically during long background tasks |
| `tabs` | Locate Gemini tabs, detect multi-account URL prefixes, and set `autoDiscardable: false` |
| `offscreen` | Run a lightweight Offscreen Worker timer for background checks without Debugger API banners |
| `scripting` | Execute safe MAIN-world composer input/send, auto-fill Gemini's Skill form, and self-heal after reloads |
| `host_permissions` (`gemini.google.com`) | Restrict content script injection strictly to Gemini Web |
| `optional_host_permissions` (`https://*/*`, `http://*/*`) | Disabled by default; requested per-domain only when you explicitly click **Probe** |

---

## Repository Structure

```text
gemini-always-allow/
├── README.md                        # Chinese documentation
├── README.en.md                     # English documentation
├── CHANGELOG.md                     # Release changelog
├── LICENSE                          # MIT License
├── docs/images/                     # README popup screenshots (popup-zh.png / popup-en.png)
├── .github/
│   ├── ISSUE_TEMPLATE/bug_report.md # Bug report template
│   └── workflows/release.yml        # Auto-validation (JS / manifest / icons / Skill) & Releases workflow
└── extension/                       # Chrome extension root (load this folder)
    ├── manifest.json                # Extension manifest (Manifest V3)
    ├── background.js                # Keep-awake, MAIN-world send & Skill installer
    ├── content.js                   # Auto-approve, smart continue, quick-insert & diagnostics
    ├── keep-awake.js                # Tab keep-awake helper
    ├── offscreen.html / .js / -worker.js
    ├── popup.html / popup.js        # Dual-tab bilingual popup, MCP probe & SKILL.md parser
    ├── skills/SKILL.md              # Bundled auto-continue & project-rules protocol (single source)
    └── icons/                       # Transparent extension icons (16 / 48 / 128 + README 512px logo)
```

---

## License & Credits

* **License**: Released under the **[MIT License](./LICENSE)**.
* **Recommended Pairing**: Works with any MCP-compatible local server, such as **[cosmosomo/WebAI2PC](https://github.com/cosmosomo/WebAI2PC)**.
