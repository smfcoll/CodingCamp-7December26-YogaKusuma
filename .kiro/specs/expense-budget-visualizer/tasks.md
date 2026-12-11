# Implementation Plan: Expense & Budget Visualizer

## Overview

Build a zero-dependency, single-page expense tracker as three files (`index.html`, `css/style.css`, `js/app.js`). Chart.js is pulled from CDN. All state lives in an in-memory array mirrored to `localStorage`. A single `render()` call keeps the transaction list, total balance, and pie chart in sync after every mutation.

## Tasks

- [x] 1. Create project file structure and static HTML skeleton
  - Create `index.html`, `css/style.css`, and `js/app.js` at the workspace root
  - Add the `<meta name="viewport">` tag in `<head>` for mobile rendering
  - Add the Chart.js CDN `<script>` tag (jsDelivr) before `js/app.js`
  - Add all required structural elements: header with theme toggle button, total-balance card, transaction-input form (`#expense-form`) with Item Name text field, Amount number field, Category `<select>` (`#category`), form error paragraph (`#form-error`), custom-category form (`#category-form`) with its own error paragraph (`#cat-error`), sort `<select>` (`#sort-select`), transaction list (`#transaction-list`), and pie-chart `<canvas>` (`#chart`)
  - Link `css/style.css` from `<head>`
  - _Requirements: 1.1, 1.4, 4.4, 7.2, 8.1, 8.2, 9.1, 10.1_

- [x] 2. Implement data layer in `js/app.js`
  - [x] 2.1 Define storage constants, state variables, and `loadData()` / `saveData()` / `saveCats()`
    - Declare `STORAGE_KEY_TX`, `STORAGE_KEY_CATS`, `STORAGE_KEY_THEME`, and `DEFAULT_CATS = ['Food', 'Transport', 'Fun']`
    - Declare `let transactions = []`, `let categories = []`, `let sortMode = 'none'`
    - Implement `loadData()`: wrap both `JSON.parse` calls in a `try/catch`; fall back to `[]` / `[...DEFAULT_CATS]` on any error or non-array value; seed categories with defaults when absent
    - Implement `saveData()`: `localStorage.setItem(STORAGE_KEY_TX, JSON.stringify(transactions))`
    - Implement `saveCats()`: `localStorage.setItem(STORAGE_KEY_CATS, JSON.stringify(categories))`
    - Add the section comment `// --- Data Layer ---`
    - _Requirements: 1.4, 5.1, 5.2, 5.3, 5.4, 8.3_

  - [ ]* 2.2 Write property test for the balance invariant
    - **Property 1: Balance equals sum of all transaction amounts**
    - For any sequence of add and delete operations, `totalBalance === transactions.reduce((s,t) => s + t.amount, 0)`; when the list is empty the balance is 0
    - Use a lightweight PBT approach: generate random arrays of transaction objects (random positive `amount` values), call the balance-calculation logic directly, and assert the invariant holds
    - **Validates: Requirements 3.1, 3.2, 3.3**

- [x] 3. Implement rendering functions in `js/app.js`
  - [x] 3.1 Implement `populateCatSelect()`, `updateBalance()`, and `renderList()`
    - `populateCatSelect()`: clear and repopulate both `#category` and any sort-related category option from the `categories` array
    - `updateBalance()`: sum `transactions` amounts, format as currency, write to `#total-balance`
    - `renderList()`: apply `sortMode` to a copy of `transactions` (never mutate the source array), build one list item per transaction showing name, amount, and category, include a `delete-btn` button with a `data-id` attribute, and render the empty-state placeholder when the list is empty
    - Add the section comment `// --- Rendering ---`
    - _Requirements: 2.1, 2.4, 3.1, 3.3, 10.2, 10.3_

  - [x] 3.2 Initialise Chart.js and implement `updateChart()`
    - Implement `initChart()`: call `new Chart(canvas, { type: 'pie', ... })` once on `DOMContentLoaded`; store the instance in `let chart`
    - Implement `updateChart()`: aggregate `transactions` by category, write to `chart.data.labels` and `chart.data.datasets[0].data`, call `chart.update()`; pass empty arrays when there are no transactions so Chart.js renders a blank canvas
    - Add the section comment `// --- Chart ---`
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 3.3 Implement the top-level `render()` orchestrator
    - Call `updateBalance()`, `renderList()`, and `updateChart()` in sequence
    - This is the single entry point called after every state mutation
    - _Requirements: 3.2, 4.2_

- [x] 4. Implement event handlers in `js/app.js`
  - [x] 4.1 Add submit handler for `#expense-form`
    - Validate: reject if Item Name is empty, Amount is empty, or Amount ≤ 0; display error in `#form-error` and return early
    - On valid input: create a Transaction object using `crypto.randomUUID()`, push to `transactions`, call `saveData()`, call `render()`, clear the form fields, and return focus to the Item Name field
    - Clear `#form-error` on each valid submission
    - Add the section comment `// --- Event Handlers ---`
    - _Requirements: 1.2, 1.3, 5.1_

  - [x] 4.2 Add delegated click handler on `#transaction-list` for `.delete-btn`
    - Read `data-id` from the clicked button, filter `transactions` by that id, call `saveData()`, call `render()`
    - _Requirements: 2.3, 5.2_

  - [x] 4.3 Add submit handler for `#category-form`
    - Validate: reject if the name is empty or already exists in `categories` (case-insensitive comparison); display error in `#cat-error`
    - On valid input: push to `categories`, call `saveCats()`, call `populateCatSelect()`
    - _Requirements: 9.2, 9.3_

  - [x] 4.4 Add change handler for `#sort-select`
    - Update `sortMode` and call `render()`; do not write to `localStorage`
    - _Requirements: 10.2, 10.3_

  - [x] 4.5 Add click handler for the theme-toggle button
    - Toggle the `data-theme` attribute on `<html>` between `"light"` and `"dark"`
    - Persist the chosen value with `localStorage.setItem(STORAGE_KEY_THEME, ...)`
    - Update the button's visible label to reflect the current mode
    - On `loadData()` (or `DOMContentLoaded`), read the persisted theme and apply it; default to Light Mode when absent
    - _Requirements: 11.1, 11.2, 11.3, 11.4_

- [x] 5. Checkpoint — verify core functionality
  - Ensure all tests pass, ask the user if questions arise.
  - Open `index.html` in a browser and confirm: form adds transactions, list displays them, balance updates, chart renders, delete works, page reload restores state.

- [x] 6. Write CSS in `css/style.css`
  - [x] 6.1 Define CSS custom properties and base styles
    - Define `:root` custom properties: `--bg`, `--surface`, `--text`, `--accent`, `--danger`, `--border`
    - Define `[data-theme="dark"]` overrides for all six properties
    - Apply base `body` styles using the custom properties (background, text colour, font)
    - _Requirements: 11.2_

  - [x] 6.2 Style the layout and components
    - Header: sticky, full-width, flexbox with space-between for title and toggle button
    - Total-balance card: prominent, centred, large font size
    - Form fields: full-width, stacked vertically by default; `min-height: 44px` on all inputs, selects, and buttons
    - Transaction list: `max-height: 40vh; overflow-y: auto` to allow internal scroll without page scroll
    - Pie chart canvas: centred, `max-width: 400px`
    - Empty-state paragraph: visible only when list is empty
    - `@media (min-width: 600px)`: switch form row to `display: flex; flex-wrap: wrap` for inline layout
    - _Requirements: 2.2, 7.1, 7.3_

- [x] 7. Add descriptive section comments and validate cross-browser compatibility
  - Confirm the four section comments are present in `js/app.js`: `// --- Data Layer ---`, `// --- Rendering ---`, `// --- Chart ---`, `// --- Event Handlers ---`
  - Review all JS for ES2015+ features not supported in current stable Chrome, Firefox, Edge, and Safari; replace any non-standard usage
  - Confirm no frameworks, preprocessors, or build tools are referenced anywhere
  - _Requirements: 6.1, 6.2, 8.2, 8.3_

- [x] 8. Final checkpoint — full manual regression
  - Ensure all tests pass, ask the user if questions arise.
  - Run the full manual checklist from the design Testing Strategy: happy path, validation, delete, persistence, custom category, sort, theme, empty state, mobile 320 px viewport, and cross-browser.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP.
- Each task references specific requirements for traceability.
- Checkpoints (tasks 5 and 8) ensure incremental validation at meaningful milestones.
- Property test task 2.2 targets the one universal invariant identified in the design (Property 1). The balance-calculation function can be extracted from `app.js` and exercised directly without a browser.
- The sort control never writes to `localStorage` (Requirement 10.3); this must be preserved carefully in task 4.4.
- `crypto.randomUUID()` is used for transaction IDs — natively supported in all four target browsers without polyfills.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "3.1"] },
    { "id": 3, "tasks": ["3.2", "3.3"] },
    { "id": 4, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5"] },
    { "id": 5, "tasks": ["5"] },
    { "id": 6, "tasks": ["6.1"] },
    { "id": 7, "tasks": ["6.2"] },
    { "id": 8, "tasks": ["7"] },
    { "id": 9, "tasks": ["8"] }
  ]
}
```
