<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Inventory project agents

Use [CONTEXT.md](CONTEXT.md) as a reference for the legacy inventory workflow. Confirm requirements against the current task and implementation.

Use these custom agents when the user requests delegation. Assign only the roles relevant to the task and coordinate edits when several agents touch the same area.

| Role | Agent |
| --- | --- |
| Manager + Analyst | `manager_analyst` |
| Database | `database` |
| UI/UX + Frontend | `ui_ux_frontend` |
| Tester | `tester` |
| QA + Security | `qa_security` |
| Coder | `coder` |

Agent definitions in `.codex/agents/` list their assigned skills. Start Codex with `stock` as the working directory to discover the project skills in `.agents/skills/`.

## Agent skills

### Issue tracker

Track issues and specs in GitHub Issues for `ruhamab2007/stock-system`. See `docs/agents/issue-tracker.md`.

### Domain docs

Use a single-context layout with `GLOSSARY.md` and `docs/adr/`. The legacy workflow is documented in `CONTEXT.md`. See `docs/agents/domain.md`.

<!-- red-wyvern-ui-kit:start -->
## UI — Red Wyvern UI Kit v0.6.0 (บังคับ)

โปรเจคนี้ใช้ Theme และ Style จาก **Red Wyvern UI Kit** ที่ `node_modules/red-wyvern-ui-kit`
**ก่อนสร้างหรือแก้ UI ใดๆ ต้องอ่าน `DESIGN.md` ที่ root ของโปรเจคนี้ให้ครบทั้งไฟล์** แล้วทำตามกฎและคัดลอกโครง markup จากไฟล์นั้น
(token สี/ฟอนต์/มุมโค้ง, ลำดับโหลด assets, app shell, breadcrumb, AG Grid, Do's/Don'ts อยู่ในไฟล์นั้นครบ) · เอกสารเพิ่มเติม `node_modules/red-wyvern-ui-kit/docs/`, ตัวอย่างหน้าเต็ม `node_modules/red-wyvern-ui-kit/web/*.html`
ห้ามแก้ `DESIGN.md` ในโปรเจคนี้ — `init` เขียนทับทุกครั้ง

สรุปกฎหลัก:

- ฟอนต์: **TH Sarabun** ในรูปแบบ `'Sarabun'` จาก `public/red-wyvern-ui-kit/css/font.css` (family เดียว เลือกน้ำหนักด้วย font-weight)
- Component: **CoreUI 5** (`@coreui/coreui` / `@coreui/react`) + class `.x-*` จาก `kit.css`
- ตาราง: **ทุก section ใน Content ที่แสดงข้อมูลแบบตารางใช้ AG Grid Community 36** ใน `.x-grid` + `gridTheme()` ของ kit (รวมตารางเล็ก/สรุป) — ห้าม `<table>` / `.table` / `CTable` / DataTables
- ไอคอน: **CoreUI Icons**
- App shell: เมนูหลัก ≤ 3 หน้า → ไม่มี Left Sidebar ใช้ top-nav `.x-topnav` · มากกว่า 3 หน้า → Sidebar สี primary `.sidebar.x-sidebar` + header `.x-appbar` · แถบบนทั้งสองแบบแสดงรูป + ชื่อ + หน่วยงานผู้ login (`.x-account`) ไม่แสดงตำแหน่ง · หน่วยงาน ≤ 25 ตัวอักษร เกินให้ตัดแล้วต่อ `...`
- สีหลัก `#b33939`, พื้นแอปเทา `#f1f4f6`, การ์ด/ตารางขาว
- Assets ของ kit อยู่ที่ `public/red-wyvern-ui-kit` — เป็นสำเนาจาก kit ที่ `npx red-wyvern-ui-kit init` เขียนทับได้ทุกครั้ง จึงแก้ style ที่ repo ของ kit แล้วอัปเดตเวอร์ชัน
<!-- red-wyvern-ui-kit:end -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
