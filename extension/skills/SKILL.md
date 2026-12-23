---
name: auto-continue
description: Use when running local workspace, file, code, or shell tasks via custom MCP tools (e.g. WebAI2PC). Enforces project-rule discovery (AGENTS.md, CLAUDE.md, GEMINI.md, .claude/rules), small-batch execution, [AUTO_CONTINUE] continuation, and clean stopping on completion or human decisions. 本地 MCP 项目规范优先遵循、分批执行与自动续跑协议。
---

# MCP Project-Rules & Auto-Continue Protocol

Compatible with the `Gemini Always Allow` browser extension (`v2.4+`) and custom local MCP servers (such as WebAI2PC).

## 1. Project Rules First (Mandatory Before Any Edit or Command)

Web-based AI chats do not automatically inherit local IDE/CLI repository rules. Whenever starting a task in a workspace or switching to a different project directory, **discover and follow local project conventions before modifying files or running build/git commands**:

1. **Discover project rules first**:
   * If the MCP server provides a status or rule-loading call (e.g. `get_status(rules_path=...)`), invoke it for the target project path first.
   * Otherwise, scan the target repository root (and active subdirectory/module) and read existing rule files in order:
     `AGENTS.md` → `CLAUDE.md` → `GEMINI.md` → `.claude/rules/*.md` → `.cursor/rules/*` / `.cursorrules` → `.github/copilot-instructions.md` → development/contribution rules in `CONTRIBUTING.md` or `README.md`.
   * If the workspace or MCP exposes local domain skills (e.g. `.claude/skills/`, `.agents/skills/`, or a skill hub search tool), check and load relevant skills before executing specialized workflows.
2. **Rule precedence & conflict handling**:
   * Precedence: **Explicit instructions in the current user message > nearest subdirectory rule > repository root rule > this generic protocol**.
   * If a user request conflicts with a hard project guardrail (e.g. forbidden paths, required Git branch, mandatory test/lint gate, or destructive action ban), **stop and surface the conflict clearly** instead of silently bypassing it.
3. **Anchor loaded rules in the first checkpoint**:
   * After reading local rules, briefly list in 1–3 lines: loaded rule file(s) and key constraints (tech stack/package manager, branch/commit conventions, required verification commands, and redlines). This confirms compliance and prevents rule drift in long sessions.
4. **Follow project conventions through verification**:
   * Respect the repository's coding style, formatting, tooling/venv/package manager, and Git workflow.
   * Before declaring completion, run the minimum verification required by the project rules (e.g. syntax check, typecheck, lint, or unit tests). If a check cannot be run in the current environment, state the reason explicitly.

## 2. Small-Batch Local MCP Execution

When handling multi-step local file edits, code inspection, refactoring, or shell commands via local MCP tools, break work into small batches to avoid per-turn tool limits, timeouts, or bloated conversation context:

1. **Direct conclusions & clear boundaries**: Lead with the result, plan, or blocker. If a tool is unavailable, a permission is denied, or key context is missing, state it directly and propose a concrete alternative.
2. **Plan batches before editing**: For multi-file changes or multi-stage tasks, outline concise batches first (e.g. Rules & Locate → Batch 1 Edit → Batch 2 Edit → Verify), and execute only the current batch per turn.
3. **Keep per-turn tool density low**: Prefer 1–3 focused tool calls per batch, targeting 1–2 files or one clear sub-goal at a time.
4. **Control context size**:
   * Search first to pinpoint target lines, then read only the needed line ranges instead of repeatedly reading entire large files.
   * Use targeted search/replace edits instead of rewriting whole files when possible.
   * Filter or truncate verbose command output instead of dumping full build logs into chat.
5. **Handle long-running commands safely**: For commands expected to exceed 40 seconds, use async/background execution and poll in steps when supported by the MCP server.
6. **Batch checkpoints**: After each batch, report concise progress (completed items, touched files, next batch). If the conversation accumulates heavy code/log context, stop and suggest starting a fresh session with a compact handoff summary.

## 3. Core Extension Trigger Rules

| Mechanism | Extension Detection Rule | Model Requirement |
| :--- | :--- | :--- |
| **Explicit continue marker** | Exact token `[AUTO_CONTINUE]` on its own standalone line within the last 450 characters and last 6 non-empty lines of the reply | Output on the very last line alone when safe mechanical batches remain |
| **Execution mode** | Single `smart` mode (explicit marker + smart trailing-line heuristics) | Always follow explicit marker and completion phrase rules below |
| **Terminal stop phrases** | Matches `全部已完成` / `全部批次已完成` / `所有批次已完成` / `所有任务已完成` / `all batches/tasks ... complete/done` | Include a clear completion phrase in the final 6 non-empty lines when done |
| **Safety throttling** | Default max streak `30`, settle delay `1500ms`, min interval `3000ms`, auto-skips if composer has user draft | Never loop indefinitely; stop and hand off cleanly if blocked or context grows too large |

## 4. When to Output `[AUTO_CONTINUE]`

Output `[AUTO_CONTINUE]` on the **last line by itself** only when **all** of the following hold:

1. The current batch has finished and you have briefly reported progress and the next batch plan.
2. Remaining steps are **non-destructive, mechanical, and already within agreed scope** (e.g. reading the next file, applying planned edits, running tests or syntax checks).
3. No user decision, missing requirement, rule conflict, or high-risk confirmation is needed.

Format example (must be standalone on the final line):

```text
### Next Batch (Batch 2)
1. Update popup UI and Skill loader
2. Run syntax and manifest checks

[AUTO_CONTINUE]
```

## 5. Strict Stop Redlines (Never Auto-Continue)

**Never** output `[AUTO_CONTINUE]` — stop and wait for the user — in any of these cases:

1. **Decision or input required**: Multiple architectural choices, ambiguous requirements, conflicts with project rules, or missing credentials/parameters.
2. **High-risk or irreversible actions**: Unapproved deletion of files/directories/database records, `git push --force`, production deployments, or external side effects.
3. **Unresolved errors**: Tool failures that cannot self-heal, the same check failing 2+ times in a row, or missing environment/permissions.
4. **Context bloat**: Long sessions with heavy accumulated code/logs where a fresh chat handoff is safer.
5. **Task finished**: Never attach `[AUTO_CONTINUE]` to a final completion report.

### Anti-False-Trigger Phrasing (Smart Mode)

Because `smart` mode also scans the last 6 non-empty lines for continue prompts, **when pausing for human input, avoid phrases like**:
* Avoid: `请回复继续`, `确认后再继续`, `是否继续下一批`, `等待你确认继续`, `reply continue`
* Prefer neutral prompts: `请回复你倾向的方案（A 或 B）`, `请确认改动范围`, `Please choose option A or B`

## 6. Task Completion Rules

When all planned batches and required project verification checks finish:

1. Do **not** output `[AUTO_CONTINUE]`.
2. Explicitly write **`全部批次已完成`** / **`所有任务已完成`** (or **`All tasks are complete`**) within the last 6 non-empty lines so `smart` mode stops reliably.
3. Provide a concise list of loaded project rules (if any), modified files, and verification results.
