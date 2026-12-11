---
version: alpha
name: Red Wyvern UI Kit
description: Calm grey canvas, white paper surfaces, one confident brick-red action per screen. Thai-first (Sarabun), built on CoreUI 5 + AG Grid 36.
colors:
  primary: "#b33939"
  primary-subtle: "#f0d7d7"
  primary-emphasis: "#481717"
  secondary: "#6b7785"
  success: "#178835"
  success-subtle: "#d1e7d7"
  success-emphasis: "#093615"
  info: "#187ca9"
  info-subtle: "#d1e5ee"
  info-emphasis: "#0a3244"
  warning: "#f0a020"
  warning-subtle: "#fcecd2"
  warning-emphasis: "#60400d"
  danger: "#e03131"
  danger-subtle: "#f9d6d6"
  danger-emphasis: "#5a1414"
  accent: "#ffd479"
  ink: "#16202c"
  ink-soft: "#516070"
  line: "#dde5ea"
  line-strong: "#c3ced7"
  canvas: "#f1f4f6"
  surface: "#ffffff"
  surface-sunk: "#f5f8fa"
  on-primary: "#ffffff"
typography:
  h1:
    fontFamily: Sarabun
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.25
  h2:
    fontFamily: Sarabun
    fontSize: 1.625rem
    fontWeight: 700
    lineHeight: 1.3
  h3:
    fontFamily: Sarabun
    fontSize: 1.3125rem
    fontWeight: 600
    lineHeight: 1.35
  h4:
    fontFamily: Sarabun
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.4
  body-md:
    fontFamily: Sarabun
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: Sarabun
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Sarabun
    fontSize: 0.8125rem
    fontWeight: 600
    lineHeight: 1.4
  grid-cell:
    fontFamily: Sarabun
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  sm: 7px
  md: 10px
  grid: 12px
  lg: 14px
  pill: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: 6px 12px
    height: 38px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
  button-danger-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger-emphasis}"
    rounded: "{rounded.md}"
  breadcrumb-back:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.pill}"
    height: 34px
    padding: 0 14px 0 10px
  breadcrumb-current:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 20px
  app-canvas:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
  grid-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.grid}"
  grid-header:
    backgroundColor: "{colors.surface-sunk}"
    textColor: "{colors.ink-soft}"
    height: 46px
  grid-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.grid-cell}"
    height: 72px
  grid-row-hover:
    backgroundColor: "#fafbfc"
    textColor: "{colors.ink}"
  grid-row-selected:
    backgroundColor: "{colors.primary-subtle}"
    textColor: "{colors.primary-emphasis}"
  pill-ok:
    backgroundColor: "{colors.success-subtle}"
    textColor: "{colors.success-emphasis}"
    rounded: "{rounded.pill}"
  pill-warn:
    backgroundColor: "{colors.warning-subtle}"
    textColor: "{colors.warning-emphasis}"
    rounded: "{rounded.pill}"
  pill-info:
    backgroundColor: "{colors.info-subtle}"
    textColor: "{colors.info-emphasis}"
    rounded: "{rounded.pill}"
  pill-stop:
    backgroundColor: "{colors.danger-subtle}"
    textColor: "{colors.danger-emphasis}"
    rounded: "{rounded.pill}"
  pill-neutral:
    backgroundColor: "{colors.surface-sunk}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
  pill-brand:
    backgroundColor: "{colors.primary-subtle}"
    textColor: "{colors.primary-emphasis}"
    rounded: "{rounded.pill}"
  hero-band:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.accent}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: 38px
  divider:
    backgroundColor: "{colors.line}"
  divider-strong:
    backgroundColor: "{colors.line-strong}"
  link:
    textColor: "{colors.primary}"
  badge-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-primary}"
  status-success:
    backgroundColor: "{colors.success}"
    textColor: "{colors.on-primary}"
  status-info:
    backgroundColor: "{colors.info}"
    textColor: "{colors.on-primary}"
  status-warning:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.ink}"
  status-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-primary}"
  sidebar:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    width: 16rem
  sidebar-narrow:
    backgroundColor: "{colors.primary}"
    width: 4rem
  topnav:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: 56px
  appbar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    height: 56px
  account-photo:
    backgroundColor: "{colors.surface-sunk}"
    rounded: "{rounded.pill}"
    size: 34px
  account-name:
    typography: "{typography.label}"
  button-logout:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    rounded: "{rounded.sm}"
---

> **ไฟล์นี้คือกฎบังคับของ UI ทั้งหมดในโปรเจค** — อ่านทั้งไฟล์ก่อนสร้างหรือแก้หน้าจอทุกครั้ง แล้วทำตามตัวอย่าง markup ในไฟล์นี้ตรงตัว
> `public/red-wyvern-ui-kit` = โฟลเดอร์ assets ของ kit ในโปรเจคนี้ · `node_modules/red-wyvern-ui-kit` = ที่อยู่ kit (เอกสารเพิ่มเติมใน `node_modules/red-wyvern-ui-kit/docs/`, ตัวอย่างหน้าเต็มใน `node_modules/red-wyvern-ui-kit/web/*.html`)
> ถ้ากฎในไฟล์นี้ขัดกับความเคยชินหรือค่า default ของไลบรารี ให้ยึดไฟล์นี้

## Overview

ระบบงานภายในหน่วยงานที่ผู้ใช้ทำงานกับ **รายการและฟอร์ม** ทั้งวัน ดีไซน์จึงสงบ อ่านง่าย และรองรับข้อมูลหนาแน่น
พื้นแอปเป็นเทาอ่อน (canvas `#f1f4f6`) ส่วนพื้นผิวที่ยกขึ้น (การ์ด ตาราง modal dropdown) เป็น **กระดาษขาว** เสมอ สีแดงอิฐ `#b33939` เป็นสีเดียวที่ "สั่งให้ทำ" และใช้กับ action หลักหนึ่งจุดต่อหน้า

สแตกมีชุดเดียว ห้ามเพิ่มหรือเปลี่ยนเป็นไลบรารีอื่น:

| เรื่อง | ใช้ | ห้ามใช้ |
|---|---|---|
| ฟอนต์ | `'Sarabun'` จาก `public/red-wyvern-ui-kit/css/font.css` (TH Sarabun รุ่นใหม่) | THSarabunNew / THSarabunPSK, Google Fonts CDN, ฟอนต์อื่น |
| Component | CoreUI 5.9 (`@coreui/coreui` / `@coreui/react`) + class `.x-*` จาก `kit.css` | Tailwind, MUI, Ant, shadcn, Bootstrap theme อื่น, CSS ที่เขียนสีเอง |
| ตาราง | AG Grid Community 36.2 + `UIKIT.gridTheme()` ใน `.x-grid` | `<table>`, `.table`, `CTable`, DataTables |
| ไอคอน | CoreUI Icons 3.1 (`data-icon="cil…"` / `@coreui/icons-react`) | Font Awesome, lucide, Bootstrap Icons, emoji แทนไอคอน |

### ลำดับโหลด (HTML / PHP view)

```html
<html lang="th">
<head>
  <link rel="stylesheet" href="public/red-wyvern-ui-kit/css/font.css">
  <link rel="stylesheet" href="public/red-wyvern-ui-kit/css/coreui-theme.min.css">
  <link rel="stylesheet" href="public/red-wyvern-ui-kit/css/kit.css">
  <style>.icon{width:1rem;height:1rem;flex:none}.icon-sm{width:.875rem;height:.875rem}</style>
</head>
<body>
  …
  <script src="public/red-wyvern-ui-kit/js/coreui.bundle.min.js"></script>
  <script src="public/red-wyvern-ui-kit/js/icons.js"></script>             <!-- เปลี่ยน data-icon="cilX" เป็น SVG -->
  <!-- หน้าที่มีตาราง -->
  <script src="public/red-wyvern-ui-kit/js/ag-grid-community.min.js"></script>
  <script src="public/red-wyvern-ui-kit/js/grid-theme.js"></script>        <!-- window.UIKIT.gridTheme / gridLocale / defaultColDef -->
</body>
```

ห้ามโหลด CSS ของ CoreUI จาก CDN หรือจาก `node_modules` ซ้ำ เพราะสีปุ่มของ kit มาจาก `coreui-theme.min.css` ที่ compile แล้ว
React / Next.js: import CSS สามไฟล์เดียวกันใน root layout แล้วใช้ `@coreui/react`, `@coreui/icons-react`, `ag-grid-react` (ดู `node_modules/red-wyvern-ui-kit/docs/usage-web.md`)

## Colors

- **Primary #b33939** — ปุ่มหลัก ลิงก์ เลขที่เอกสาร ปุ่มย้อนกลับ แถวที่เลือก (พื้น subtle) และพื้นของ sidebar / top-nav · ห้ามใช้เป็นพื้นที่กว้างที่อื่น
- **Secondary #6b7785** — ปุ่มรอง ข้อความรอง
- **Success / Info / Warning / Danger** — ใช้แสดงสถานะเท่านั้น ในรูป pill พื้น subtle + ตัวอักษร emphasis
- **Accent #ffd479** — สีทองใช้บนพื้นแดงเท่านั้น (บนพื้นขาว contrast ไม่ผ่าน) และใช้กับตัวอักษรใหญ่ ≥ 18.66px ตัวหนา
- **Ink #16202c / Ink soft #516070** — ข้อความหลัก / รอง
- **Canvas #f1f4f6, Surface #fff, Sunk #f5f8fa, Line #dde5ea**

ใช้สีผ่าน class ของ CoreUI (`btn-primary`, `text-body-secondary`, `bg-body-tertiary` …) หรือ CSS var ของ kit (`var(--x-ink)`, `var(--x-line)`, `var(--cui-primary)`) ห้าม hard-code hex ในหน้าจอ
เปลี่ยนสีปุ่ม/badge ต้องแก้ Sass ใน repo ของ kit แล้ว build ใหม่ (การตั้ง `--cui-primary` อย่างเดียวไม่เปลี่ยนสีปุ่ม)

## Typography

- `font-family: 'Sarabun', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif` — family เดียวทั้งไทยและอังกฤษ เลือกน้ำหนักด้วย `font-weight` 300–800 (ไฟล์ตัวหนาจริงผูกไว้ใน `font.css`)
- เมื่อมีคนพูดถึง "TH Sarabun", "TH Sarabun New" หรือ "THSarabunPSK" ให้ใช้ `'Sarabun'` ของ kit แทน
- ขนาดฐาน 16px, line-height 1.55 (สระ/วรรณยุกต์ไทยต้องมีที่ว่าง) · หัวข้อ 700/600, เนื้อหา 400, label 13px/600
- **ตัวอักษรเล็กสุด 12px** · ตัวเลขในตารางชิดขวา จัดรูปแบบด้วย `toLocaleString('th-TH')`
- หัวหน้าเพจใช้ `<h1 class="h4 mb-1">` (h1 เชิงความหมาย ขนาด h4)
- AG Grid รับฟอนต์ผ่าน `fontFamily: 'inherit'` ใน `gridTheme()` ไม่ต้องตั้งซ้ำ

## Layout

container สูงสุด 1320px (`.container-xxl`) ระบบ 12 คอลัมน์ gap 24px · spacing ฐาน 4px (4/8/12/16/20/24/32/40/48)

### เลือก App shell ตามจำนวนหน้าในเมนูหลัก (บังคับ)

| เมนูหลัก | Shell | ตัวอย่างเต็ม |
|---|---|---|
| **ไม่เกิน 3 หน้า** | top-nav: `.x-topnav-shell` + `header.x-topnav` แถบแดง 56px มีแบรนด์ + เมนู + บัญชีผู้ใช้ **ไม่มี Left Sidebar** | `node_modules/red-wyvern-ui-kit/web/layout-topnav.html` |
| **ตั้งแต่ 4 หน้าขึ้นไป** | sidebar: `.sidebar.x-sidebar` **สีแดง primary** กว้าง 16rem (ย่อ 4rem) + header ขาว `.x-appbar` 56px · เมนูหลักทั้งหมดอยู่ใน sidebar ไม่ซ้ำใน header | `node_modules/red-wyvern-ui-kit/web/layout-sidebar.html` |

ห้ามใช้ sidebar ขาว/เทา/เข้มแบบ default ของ CoreUI · ห้ามใช้ navbar ของ Bootstrap (`.navbar`) แทน shell ของ kit

**แถบบนของทั้งสองแบบต้องแสดงผู้ login ทางขวา** (`.x-account`): รูป + ชื่อ + หน่วยงาน **ไม่แสดงตำแหน่ง**
ชื่อหน่วยงานยาวเกิน 25 ตัวอักษร ให้ตัดเหลือ 25 ตัวแรกแล้วต่อ `...` และใส่ชื่อเต็มใน `title` · ไม่มีรูปใช้ `public/red-wyvern-ui-kit/img/user-placeholder.svg` · ปุ่มออกจากระบบเป็น `btn-sm btn-outline-danger`

```html
<!-- .x-account (ใช้เหมือนกันทั้งสอง shell) -->
<li class="nav-item x-account">
  <img class="x-account-photo" src="public/red-wyvern-ui-kit/img/user-placeholder.svg" alt=""
       onerror="this.onerror=null;this.src='public/red-wyvern-ui-kit/img/user-placeholder.svg'">
  <span class="x-account-who">
    <span class="x-account-name">ชื่อ นามสกุล</span>
    <span class="x-account-dept d-none d-sm-block" title="ชื่อหน่วยงานเต็ม">ชื่อหน่วยงานตัดที่ 25 ตัวอักษร...</span>
  </span>
</li>
<li class="nav-item ms-2">
  <a class="btn btn-sm btn-outline-danger" href="/logout" title="ออกจากระบบ" data-icon="cilAccountLogout" data-icon-class="icon-sm">
    <span class="d-none d-sm-inline">ออกจากระบบ</span></a>
</li>
```

```php
<?php $dept = $user['dept']; $short = mb_strlen($dept) > 25 ? mb_substr($dept, 0, 25) . '...' : $dept; ?>
```
```ts
const short = dept.length > 25 ? dept.slice(0, 25) + '...' : dept;
```

### Top-nav shell (เมนู ≤ 3 หน้า)

```html
<div class="wrapper d-flex flex-column min-vh-100 x-topnav-shell">
  <header class="header header-sticky p-0 x-topnav">
    <div class="container-fluid px-4">
      <a class="x-bar-brand" href="/"><img class="x-bar-brand-mark" src="public/red-wyvern-ui-kit/img/logo.svg" alt=""><span class="x-bar-brand-name">ชื่อระบบ</span></a>
      <ul class="header-nav x-topnav-menu">
        <li class="nav-item"><a class="nav-link active" aria-current="page" href="/" data-icon="cilHome" data-icon-class="icon-sm">หน้าหลัก</a></li>
        <li class="nav-item"><a class="nav-link" href="/page-2" data-icon="cilList" data-icon-class="icon-sm">หน้าที่ 2</a></li>
      </ul>
      <ul class="header-nav ms-auto align-items-center">
        <!-- .x-account + ปุ่มออกจากระบบ (ด้านบน) -->
      </ul>
    </div>
  </header>
  <div class="body flex-grow-1"><div class="container-xxl">
    <!-- breadcrumb + หัวหน้า + เนื้อหา -->
  </div></div>
</div>
```

### Sidebar shell (เมนู ≥ 4 หน้า)

```html
<div class="sidebar sidebar-fixed x-sidebar" id="sidebar">
  <div class="sidebar-header">
    <a class="sidebar-brand x-bar-brand" href="/"><img class="x-bar-brand-mark" src="public/red-wyvern-ui-kit/img/logo.svg" alt=""><span class="x-bar-brand-name">ชื่อระบบ</span></a>
    <button class="btn-close btn-close-white d-lg-none" type="button" aria-label="ปิดเมนู"
      onclick="coreui.Sidebar.getInstance(document.querySelector('#sidebar')).toggle()"></button>
  </div>
  <ul class="sidebar-nav">
    <li class="nav-item"><a class="nav-link active" aria-current="page" href="/" data-icon="cilHome" data-icon-class="nav-icon">หน้าหลัก</a></li>
    <li class="nav-title">หมวดเมนู</li>
    <li class="nav-item"><a class="nav-link" href="/page-2" data-icon="cilList" data-icon-class="nav-icon">หน้าที่ 2</a></li>
  </ul>
  <div class="sidebar-footer d-none d-lg-flex"><button class="sidebar-toggler" type="button" data-coreui-toggle="unfoldable"></button></div>
</div>
<div class="wrapper d-flex flex-column min-vh-100 x-sidebar-shell">
  <header class="header header-sticky p-0 x-appbar">
    <div class="container-fluid px-4">
      <button class="header-toggler" type="button" aria-label="เมนู" data-icon="cilMenu"
        onclick="coreui.Sidebar.getInstance(document.querySelector('#sidebar')).toggle()"></button>
      <ul class="header-nav ms-auto align-items-center">
        <!-- .x-account + ปุ่มออกจากระบบ -->
      </ul>
    </div>
  </header>
  <div class="body flex-grow-1"><div class="container-xxl">
    <!-- breadcrumb + หัวหน้า + เนื้อหา -->
  </div></div>
</div>
```

React: `CSidebar className="x-sidebar"` + `CHeader className="x-appbar"` โครงเดียวกัน

### เนื้อหาในหน้า (ลำดับคงที่)

1. **Breadcrumb** `.x-crumbs-bar` (สูง 45px) — ห้าม `CBreadcrumb` / `.breadcrumb`
2. **หัวหน้า**: h1 + คำอธิบายด้านซ้าย, ปุ่ม action หลักด้านขวา
3. **เนื้อหา**: การ์ด / ฟอร์ม / AG Grid บน canvas เทา

```html
<div class="x-crumbs-bar">
  <button type="button" class="x-crumbs-back" aria-label="ย้อนกลับ" data-icon="cilArrowLeft" data-icon-class="icon-sm"
    onclick="history.length > 1 ? history.back() : location.href='/'">ย้อนกลับ</button>
  <span class="x-crumbs-sep-v"></span>
  <nav aria-label="breadcrumb"><ol class="x-crumbs">
    <li><a class="x-crumb" href="/" data-icon="cilHome" data-icon-class="icon-sm">หน้าหลัก</a></li>
    <li class="x-crumb-sep">›</li>
    <li><span class="x-crumb x-crumb-current" aria-current="page">รายการตัวอย่าง 1</span></li>
  </ol></nav>
</div>
<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
  <div><h1 class="h4 mb-1">ชื่อหน้า</h1><div class="text-body-secondary">คำอธิบายสั้นๆ</div></div>
  <button class="btn btn-primary" type="button" data-icon="cilPlus" data-icon-class="me-1">สร้างรายการ</button>
</div>
```

หน้าแรกสุด (หน้าหลัก) ไม่มีปุ่มย้อนกลับ ให้มีแค่ `ol.x-crumbs` ที่มีรายการเดียวเป็น `.x-crumb-current` · รายการสุดท้ายห้ามเป็นลิงก์

## Elevation & Depth

แยกชั้นด้วยสีพื้น (เทา → ขาว) มากกว่าเงา เงาเบามาก: `--x-shadow` การ์ด/ตาราง, `--x-shadow-card` การ์ดเด่น, `--x-shadow-pop` dropdown/popover, `--x-shadow-modal` modal

## Shapes

มุมโค้งปานกลาง: input/ปุ่ม 10px, ปุ่มเล็ก 7px, การ์ดตาราง 12px, การ์ดหลัก/modal 14px, pill/avatar/ปุ่มย้อนกลับ กลมเต็ม — ใช้ค่าที่ class ของ CoreUI + kit ให้มา ไม่ตั้ง `border-radius` เอง

## Components

ใช้ class/component ของ CoreUI ก่อน (`.btn`, `.card`, `.form-control`, `.form-select`, `.badge`, `.modal`, `.nav`, `.dropdown` / `CButton`, `CCard`, `CFormInput` …) แล้วเติม class `.x-*` ของ kit · รายการเต็มใน `node_modules/red-wyvern-ui-kit/docs/components.md`

### ปุ่ม

- `btn-primary` (แดงทึบ) **หนึ่งปุ่มต่อหน้า** สำหรับ action หลัก (บันทึก / สร้าง)
- ปุ่มรองใช้ `btn-outline-secondary` หรือ `btn-light` · ลบใช้ `btn-outline-danger` (แดงทึบ `btn-danger` ใช้เฉพาะปุ่มยืนยันใน modal ลบ)
- ปุ่มที่มีไอคอน: `data-icon="cilX" data-icon-class="me-1"` (HTML) / `<CIcon icon={cilX} className="me-1"/>` (React)

### การ์ดและฟอร์ม

- การ์ด `.card` ขาวบน canvas เทา (ห้ามการ์ดเทาบนพื้นเทา) · การ์ดเล็กใช้ `.x-card`
- ฟอร์ม: `label.form-label` อยู่เหนือ input, ช่องบังคับต่อ `<span class="text-danger">*</span>`, ใช้ `.form-control` / `.form-select` / `.form-check`
- Tabs: `.nav-underline` หรือ `.nav-pills` · Modal: `.modal` ของ CoreUI

### ตาราง — AG Grid ทุกตาราง (บังคับ)

**ทุก section ที่แสดงข้อมูลเป็นแถว × คอลัมน์ต้องใช้ AG Grid** รวมตารางรายการ ตารางสรุป รายงาน และตารางในการ์ด/แท็บ/modal ไม่ว่ากี่แถว
**ห้าม** `<table>` / `.table` / `CTable` / DataTables สำหรับแสดงข้อมูล

ห่อด้วยการ์ด `.x-grid` + หัว `.x-grid-head` และใช้ theme จาก `UIKIT.gridTheme()` (Quartz, หัว 46px พื้น sunk, แถว 72px, ไม่มีเส้นคอลัมน์)

ตารางรายการ (ค้นหา / เรียง / แบ่งหน้า): ความสูงคงที่ + footer `.x-listfoot` + `.x-pager`

```html
<div class="x-grid">
  <div class="x-grid-head">
    <div class="x-grid-count">ทั้งหมด <b id="n">0</b> รายการ</div>
    <div class="x-toolbar">
      <div class="x-search" data-icon="cilSearch" data-icon-class="icon-sm"><input class="form-control" placeholder="ค้นหา"></div>
    </div>
  </div>
  <div id="grid" style="height:470px"></div>
  <div class="x-listfoot"><div class="x-listfoot-info"></div>
    <label class="x-listfoot-size">แสดงหน้าละ <select class="form-select"><option>20</option><option>50</option><option>100</option></select></label>
    <div class="x-pager"></div></div>
</div>
<script>
const api = agGrid.createGrid(document.getElementById('grid'), {
  theme: UIKIT.gridTheme(), localeText: UIKIT.gridLocale, defaultColDef: UIKIT.defaultColDef,
  columnDefs, rowData, rowClass: 'x-row-link',
  pagination: true, paginationPageSize: 20, suppressPaginationPanel: true,
  onPaginationChanged: renderFooter,   // ตัวอย่าง renderFooter: node_modules/red-wyvern-ui-kit/web/assets/js/palette-page.js
});
</script>
```

ตารางเล็ก / สรุป (ไม่แบ่งหน้า): ไม่มี footer

```js
agGrid.createGrid(el, {
  theme: UIKIT.gridTheme().withParams({ rowHeight: 48 }), localeText: UIKIT.gridLocale,
  defaultColDef: UIKIT.defaultColDef, domLayout: 'autoHeight', columnDefs, rowData,
});
```

คอลัมน์:
- ตัวเลข `type: 'rightAligned'` + `valueFormatter: p => p.value == null ? '—' : p.value.toLocaleString('th-TH')`
- สถานะใช้ pill ใน `cellRenderer`
- React ใช้ `AgGridReact` ห่อใน `.x-grid` พร้อม theme / locale ชุดเดียวกัน (พอร์ต `public/red-wyvern-ui-kit/js/grid-theme.js` เป็น TS module)

รายละเอียดเพิ่ม (ความกว้างคอลัมน์ แถวว่าง `.x-grid-empty`): `node_modules/red-wyvern-ui-kit/docs/data-grid.md`

### Pill สถานะ

6 แบบเท่านั้น: `ok` (เสร็จ/อนุมัติ), `warn` (รอ), `info` (กำลังดำเนินการ), `stop` (ยกเลิก/ผิดพลาด), `neutral` (ร่าง/อื่นๆ), `brand` (เน้น)

```html
<span class="x-pill x-pill-ok"><span class="x-pill-dot"></span>เสร็จสิ้น</span>
```

### ไอคอน

CoreUI Icons เท่านั้น ชื่อขึ้นต้น `cil` (`cilHome`, `cilPlus`, `cilPencil`, `cilTrash`, `cilSearch`, `cilList`, `cilSettings`, `cilAccountLogout`, `cilArrowLeft`, `cilInbox` …) · HTML ใช้ `data-icon` แล้วให้ `icons.js` แปลงเป็น SVG

### หน้า login

ใช้แบบจาก `node_modules/red-wyvern-ui-kit/web/login-password.html` (รหัสผ่าน) หรือ `node_modules/red-wyvern-ui-kit/web/login-sso.html` (SSO) · รายละเอียด `node_modules/red-wyvern-ui-kit/docs/login.md`

## Do's and Don'ts

- ✅ อ่านไฟล์นี้ก่อนทำ UI ทุกครั้ง และคัดลอกโครง markup จากไฟล์นี้หรือ `node_modules/red-wyvern-ui-kit/web/*.html`
- ✅ นับเมนูหลักก่อนเลือก shell: ≤ 3 → top-nav, ≥ 4 → sidebar แดง
- ✅ แถบบนแสดงรูป + ชื่อ + หน่วยงาน (≤ 25 ตัวอักษร ต่อ `...`) ไม่มีตำแหน่ง
- ✅ พื้นเทา + การ์ดขาว · action หลักแดงทึบ 1 จุด · สถานะเป็น pill พื้นอ่อน · ข้อความไทยกระชับ
- ✅ ทุกตารางเป็น AG Grid ใน `.x-grid` + `UIKIT.gridTheme()`
- ❌ `<table>` / `.table` / `CTable` / DataTables แสดงข้อมูล
- ❌ sidebar สีขาว/เทา/เข้ม, sidebar ในระบบที่มีเมนู ≤ 3 หน้า, เมนูซ้ำทั้ง sidebar และ header
- ❌ แสดงตำแหน่งงานในแถบบน, หน่วยงานยาวไม่ตัด
- ❌ การ์ดเทาบนพื้นเทา · ปุ่มแดงทึบหลายปุ่มแข่งกัน · ลบด้วย `btn-danger` ทึบในหน้า
- ❌ `CBreadcrumb` / `.breadcrumb` · ปุ่มย้อนกลับซ้ำ · รายการปัจจุบันเป็นลิงก์
- ❌ Font Awesome / lucide / Bootstrap Icons · Tailwind / UI library อื่น · ฟอนต์อื่นหรือ THSarabunNew
- ❌ hard-code สี hex / font-family / border-radius ในหน้า · ทองบนพื้นขาว · ตัวอักษร < 12px
- ❌ แก้ไฟล์ใน `public/red-wyvern-ui-kit` โดยตรง (`init` เขียนทับ) — แก้ที่ repo ของ kit แล้วอัปเดตเวอร์ชัน
