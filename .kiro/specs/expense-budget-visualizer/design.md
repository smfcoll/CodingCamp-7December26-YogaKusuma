# Design Document

## Overview

The Expense & Budget Visualizer is a zero-dependency, single-page web application delivered as three files: `index.html`, `css/style.css`, and `js/app.js`. There is no build step, no server, and no framework. Chart.js is loaded from a CDN script tag. All state lives in an in-memory JavaScript array that is mirrored to `localStorage` on every mutation. The UI re-renders reactively: every add, delete, sort, or theme change calls a single `render()` function that syncs the DOM, the total balance, and the pie chart in one pass.

### Key Decisions

| Decision | Choice | Rationale |
|---|---|---|
| State model | Single in-memory array + localStorage mirror | Simple, synchronous, no race conditions |
| Chart library | Chart.js 4 from jsDelivr CDN | No install; widely supported; good pie/doughnut API |
| Theming | CSS custom properties toggled via `data-theme` on `<html>` | One attribute flip changes every colour; no JS style manipulation |
| Unique IDs | `crypto.randomUUID()` | Native, no library needed; supported in all four target browsers |
| Sort state | Module-level variable, not stored in localStorage | Sorting is display-only (Requirement 10.3) |
| Custom categories | Stored in a separate `localStorage` key alongside transactions | Survives reload independently of the transaction list |

---

## Architecture

The app is organised into four logical sections inside `js/app.js`, each separated by a section comment:

```
┌─────────────────────────────────┐
│           index.html            │  Static markup + CDN script tag
└───────────────┬─────────────────┘
                │ DOMContentLoaded
┌───────────────▼─────────────────┐
│   1. Data Layer (app.js)        │  load / save / mutate transactions
│   2. Rendering (app.js)         │  render(), renderList(), updateChart()
│   3. Chart (app.js)             │  Chart.js instance lifecycle
│   4. Event Handlers (app.js)    │  form submit, delete, sort, theme, custom cat
└───────────────┬─────────────────┘
                │ reads / writes
┌───────────────▼─────────────────┐
│         localStorage            │  transactions[], categories[], theme
└─────────────────────────────────┘
```

### Page Layout (responsive, mobile-first)

```
┌──────────────────────────────────┐
│  Header: title  [🌙 Dark Mode]   │  sticky, full-width
├──────────────────────────────────┤
│  Total Balance: $0.00            │  prominent card
├──────────────────────────────────┤
│  [Add Transaction form]          │  stacked fields on mobile,
│  Item Name  Amount  Category     │  inline on ≥ 600 px
│  [Add Custom Category]           │
│  [Add Expense]                   │
├──────────────────────────────────┤
│  Sort: [dropdown]                │
│  ┌────────────────────────────┐  │
│  │ Transaction List           │  │  max-height + overflow-y: auto
│  │  Item · $X.XX · Category ✕ │  │
│  └────────────────────────────┘  │
├──────────────────────────────────┤
│  [Pie Chart canvas]              │  centred, max-width 400 px
└──────────────────────────────────┘
```

---

## Components and Interfaces

### Data Layer

```js
// Storage keys
const STORAGE_KEY_TX   = 'ebv_transactions';
const STORAGE_KEY_CATS = 'ebv_categories';
const STORAGE_KEY_THEME = 'ebv_theme';

// In-memory state
let transactions = [];   // Transaction[]
let categories   = [];   // string[]  (all categories, built-in + custom)
let sortMode     = 'none'; // 'none' | 'amount-desc' | 'amount-asc' | 'category-asc'

function loadData()   { /* read localStorage, populate transactions & categories */ }
function saveData()   { /* write transactions to localStorage */ }
function saveCats()   { /* write categories to localStorage */ }
```

**Transaction object shape:**
```js
{
  id:       string,   // crypto.randomUUID()
  name:     string,   // item name
  amount:   number,   // positive float
  category: string    // category label
}
```

### Rendering

```js
function render()          { /* orchestrates all visual updates */ }
function renderList()      { /* builds transaction list DOM */ }
function updateBalance()   { /* sums amounts, writes to #total-balance */ }
function updateChart()     { /* recomputes category totals, updates Chart.js */ }
function populateCatSelect() { /* fills #category and #sort selects */ }
```

`render()` is the single entry point called after every state mutation. It calls all four sub-functions so the page is always consistent.

### Chart Module

The Chart.js instance is created once on `DOMContentLoaded` and updated (not recreated) on subsequent renders via `chart.data.labels`, `chart.data.datasets[0].data`, and `chart.update()`.

```js
let chart = null;

function initChart()   { /* new Chart(canvas, config) */ }
function updateChart() { /* mutate chart.data and call chart.update() */ }
```

When the transaction list is empty, the chart is updated with empty arrays so Chart.js renders a blank canvas (Requirement 4.3).

### Event Handlers

| Event | Element | Handler behaviour |
|---|---|---|
| `submit` | `#expense-form` | Validate → add transaction → save → render |
| `click` | `.delete-btn` (delegated to list) | Remove by id → save → render |
| `change` | `#sort-select` | Update `sortMode` → render (no localStorage write) |
| `submit` | `#category-form` | Validate → add category → saveCats → populateCatSelect |
| `click` | `#theme-toggle` | Toggle `data-theme` on `<html>` → persist → update button label |

---

## Data Models

### localStorage Layout

| Key | Value | Written by |
|---|---|---|
| `ebv_transactions` | `JSON.stringify(Transaction[])` | `saveData()` |
| `ebv_categories` | `JSON.stringify(string[])` | `saveCats()` |
| `ebv_theme` | `"light"` \| `"dark"` | theme toggle handler |

### Category Initialisation

On `loadData()`, if `ebv_categories` is absent or empty, categories is seeded with `['Food', 'Transport', 'Fun']`. This guarantees the three defaults always exist (Requirement 1.4) while still allowing custom additions to persist (Requirement 9.2).

---

## Error Handling

**Requirement 5.4 — localStorage unavailable or corrupt data:**

```js
function loadData() {
  try {
    transactions = JSON.parse(localStorage.getItem(STORAGE_KEY_TX)) ?? [];
    categories   = JSON.parse(localStorage.getItem(STORAGE_KEY_CATS)) ?? DEFAULT_CATS;
    if (!Array.isArray(transactions)) transactions = [];
    if (!Array.isArray(categories))   categories   = [...DEFAULT_CATS];
  } catch {
    transactions = [];
    categories   = [...DEFAULT_CATS];
  }
}
```

Both `JSON.parse` failures and non-array values are caught, so the app always starts in a valid empty state rather than throwing.

**Form validation errors** are shown as text inside a `<p id="form-error">` element that is cleared on each valid submission and set on each invalid one. The same pattern applies to the custom category form via `<p id="cat-error">`.

---

## Theming

Two CSS custom-property blocks are defined on the `:root` selector and an override block on `[data-theme="dark"]`:

```css
:root {
  --bg:        #f9fafb;
  --surface:   #ffffff;
  --text:      #111827;
  --accent:    #6366f1;
  --danger:    #ef4444;
  --border:    #e5e7eb;
}

[data-theme="dark"] {
  --bg:        #111827;
  --surface:   #1f2937;
  --text:      #f9fafb;
  --accent:    #818cf8;
  --danger:    #f87171;
  --border:    #374151;
}
```

Every colour in the stylesheet references a custom property, so a single attribute toggle on `<html>` applies the full dark theme — no JavaScript style manipulation required (Requirement 11.2).

---

## Responsive Layout Strategy

- Base styles target mobile (320 px+): all form fields are full-width, stacked vertically.
- A single `@media (min-width: 600px)` breakpoint switches the form row to `display: flex` with `flex-wrap: wrap` so fields appear inline on wider screens.
- The transaction list uses `max-height: 40vh; overflow-y: auto` to constrain its size while allowing internal scroll (Requirement 2.2).
- Interactive controls use `min-height: 44px` to meet the touch-target requirement (Requirement 7.3).
- The viewport meta tag is set in `<head>`: `<meta name="viewport" content="width=device-width, initial-scale=1">` (Requirement 7.2).

---

## File Structure

```
index.html
css/
  style.css
js/
  app.js
```

`index.html` loads Chart.js from the jsDelivr CDN before `js/app.js` (which is deferred or placed at end of body), so `Chart` is available when `app.js` runs.

---

## Testing Strategy

There is no test framework (Requirement constraint). Manual verification covers:

- **Happy path:** add transactions across all categories, verify list, balance, and chart update.
- **Validation:** submit empty fields; submit amount = 0 and amount = -5; verify error messages appear and no transaction is added.
- **Delete:** delete a transaction; verify list, balance, and chart update and localStorage is written.
- **Persistence:** add transactions, reload page; verify they reappear.
- **Custom category:** add a valid custom category; add a duplicate (case-insensitive); add an empty name; verify error on the latter two.
- **Sort:** add transactions; cycle through all three sort modes; verify list order changes and localStorage order is unchanged.
- **Theme:** toggle dark mode; reload; verify preference is restored.
- **Empty state:** delete all transactions; verify empty-list message, zero balance, and blank chart.
- **Mobile:** test at 320 px viewport width in Chrome DevTools; verify no horizontal scroll, all controls reachable.
- **Cross-browser:** open `index.html` directly (file:// or local server) in Chrome, Firefox, Edge, Safari; run happy path in each.

---

## Correctness Properties

Most behavior in this app is CRUD, DOM rendering, or localStorage I/O — best covered by the manual checklist in the Testing Strategy section. One universal invariant across all acceptance criteria is stated below.

### Property 1: Balance equals sum of all transaction amounts

For any sequence of add and delete operations, the displayed total balance must always equal the arithmetic sum of the `amount` fields of the surviving transactions.

**Universal statement:** For all non-empty subsets T of the transaction list, `totalBalance === T.reduce((sum, t) => sum + t.amount, 0)`. When T is empty the balance is 0.

**Validates: Requirements 3.1, 3.2, 3.3**

This invariant is verified manually by adding transactions with known amounts and confirming the displayed total; it also acts as a regression guard for the delete path (Requirements 2.3, 5.2).

The remaining acceptance criteria are classified below with their recommended test strategies:

| Acceptance Criteria | Classification | Preferred test strategy |
|---|---|---|
| 1.2, 1.3 — form validation | Edge case / Example | Manual: empty fields, zero, negative, valid inputs |
| 2.3, 5.1, 5.2 — delete + persist | Example | Manual: delete item, inspect localStorage |
| 4.1–4.3 — chart segments | Example | Visual inspection after add/delete |
| 5.3, 5.4 — load + error recovery | Edge case | Manual: corrupt localStorage key, reload |
| 9.3 — duplicate category | Edge case | Manual: submit same name twice, casing variants |
| 10.1–10.3 — sort display only | Example | Manual: cycle sort modes, reload, confirm order unchanged |
| 11.2–11.4 — theme toggle + persist | Example | Manual: toggle, reload, verify preference |
