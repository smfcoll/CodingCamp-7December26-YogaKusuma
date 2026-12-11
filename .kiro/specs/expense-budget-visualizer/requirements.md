# Requirements Document

## Introduction

The Expense & Budget Visualizer is a mobile-friendly, single-page web application that helps users record, view, and understand their personal spending. It runs entirely in the browser with no backend: all data is stored in Local Storage. The app uses HTML, one CSS file, and one vanilla JavaScript file. A pie chart (Chart.js) gives an at-a-glance breakdown of spending by category. Three optional enhancements are in scope: custom categories, transaction sorting, and a dark/light mode toggle.

## Glossary

| Term | Definition |
|------|-----------|
| **App** | The Expense & Budget Visualizer single-page web application |
| **Transaction** | A single recorded expense entry with a name, amount, and category |
| **Category** | A label classifying a transaction (built-in: Food, Transport, Fun; optionally user-defined) |
| **Custom Category** | A user-defined category added beyond the three built-in ones |
| **Total Balance** | The sum of all transaction amounts currently stored |
| **Pie Chart** | A Chart.js doughnut/pie chart showing spending proportion per category |
| **Local Storage** | The browser's `localStorage` Web API used to persist transactions |
| **Transaction List** | The scrollable UI region displaying all stored transactions |
| **Dark Mode** | A colour scheme with dark backgrounds and light text |
| **Light Mode** | A colour scheme with light backgrounds and dark text (default) |

## Requirements

### Requirement 1: Transaction Input Form

**User Story:** As a user, I want to enter a transaction with a name, amount, and category so that I can track my individual expenses.

#### Acceptance Criteria

1.1 THE App SHALL display an input form containing a text field for Item Name, a numeric field for Amount, and a dropdown selector for Category.

1.2 WHEN the user submits the form with any field empty or the Amount field containing a non-positive number, THE App SHALL display an inline validation error message and SHALL NOT add a transaction.

1.3 WHEN the user submits the form with all fields valid, THE App SHALL add the transaction to the transaction list, clear the form fields, and shift focus back to the Item Name field.

1.4 THE App SHALL include Food, Transport, and Fun as the three default selectable categories in the Category dropdown.

### Requirement 2: Transaction List

**User Story:** As a user, I want to see all my recorded transactions in a scrollable list so that I can review what I have spent.

#### Acceptance Criteria

2.1 THE App SHALL display all stored transactions in a scrollable list, each showing the item name, amount, and category.

2.2 WHEN the transaction list contains more items than the visible area can show, THE App SHALL allow vertical scrolling within the list without scrolling the rest of the page.

2.3 WHEN the user clicks the delete button on a transaction, THE App SHALL remove that transaction from the list and from Local Storage immediately.

2.4 WHEN there are no transactions, THE App SHALL display a placeholder message indicating the list is empty.

### Requirement 3: Total Balance

**User Story:** As a user, I want to see my total spending at a glance so that I know how much I have spent overall.

#### Acceptance Criteria

3.1 THE App SHALL display the total balance as the sum of all transaction amounts in a prominent position at the top of the page.

3.2 WHEN a transaction is added or deleted, THE App SHALL update the total balance immediately without requiring a page reload.

3.3 WHEN there are no transactions, THE App SHALL display a total balance of 0.

### Requirement 4: Spending Pie Chart

**User Story:** As a user, I want to see a pie chart of my spending by category so that I can understand where my money goes.

#### Acceptance Criteria

4.1 THE App SHALL render a pie chart using Chart.js that displays one segment per category that has at least one transaction, sized proportionally to the total amount spent in that category.

4.2 WHEN a transaction is added or deleted, THE App SHALL update the pie chart immediately to reflect the new category totals.

4.3 WHEN there are no transactions, THE App SHALL display the pie chart canvas in an empty or placeholder state rather than hiding it.

4.4 THE App SHALL load Chart.js from a CDN so that no build step or local dependency is required.

### Requirement 5: Data Persistence

**User Story:** As a user, I want my transactions to be saved so that they are still there when I reopen the browser tab.

#### Acceptance Criteria

5.1 WHEN a transaction is added, THE App SHALL write the updated transaction list to Local Storage.

5.2 WHEN a transaction is deleted, THE App SHALL write the updated transaction list to Local Storage.

5.3 WHEN the App loads, THE App SHALL read all previously saved transactions from Local Storage and render them in the transaction list, total balance, and pie chart.

5.4 IF Local Storage is unavailable or returns invalid data, THEN THE App SHALL start with an empty transaction list and SHALL NOT throw an uncaught error.

### Requirement 6: Cross-Browser Compatibility

**User Story:** As a user, I want the app to work in any modern browser so that I can use it regardless of my setup.

#### Acceptance Criteria

6.1 THE App SHALL function correctly in the current stable releases of Chrome, Firefox, Edge, and Safari without polyfills or browser-specific code paths.

6.2 THE App SHALL use only standard Web APIs and ES2015+ JavaScript features that are natively supported across the four target browsers.

### Requirement 7: Mobile-Friendly Layout

**User Story:** As a user on a phone or tablet, I want the app to be usable on small screens so that I can record expenses on the go.

#### Acceptance Criteria

7.1 THE App SHALL use a responsive layout that adapts to viewport widths from 320 px upward without horizontal scrolling.

7.2 THE App SHALL set the viewport meta tag so that mobile browsers render the page at the device's native resolution rather than a desktop-scaled viewport.

7.3 THE App SHALL size all interactive controls (buttons, inputs, selectors) to a minimum touch target of 44 × 44 CSS pixels on mobile viewports.

### Requirement 8: Code Structure

**User Story:** As a developer, I want the codebase to be clean and minimal so that it is easy to read and maintain.

#### Acceptance Criteria

8.1 THE App SHALL be implemented in exactly one HTML file, one CSS file located in a `css/` directory, and one JavaScript file located in a `js/` directory.

8.2 THE App SHALL use no JavaScript frameworks, CSS preprocessors, or build tools; all code SHALL be plain HTML, CSS, and vanilla JavaScript.

8.3 THE App SHALL include descriptive comments in the JavaScript file marking the major logical sections (data layer, rendering, event handling).

### Requirement 9: Custom Categories (Optional)

**User Story:** As a user, I want to add my own categories so that I can classify expenses beyond the three defaults.

#### Acceptance Criteria

9.1 WHERE custom categories are supported, THE App SHALL provide a UI control that allows the user to type and add a new custom category name.

9.2 WHERE custom categories are supported, WHEN the user adds a custom category, THE App SHALL append it to the Category dropdown and persist it to Local Storage so it survives a page reload.

9.3 WHERE custom categories are supported, IF the user submits a custom category name that is empty or duplicates an existing category (case-insensitive), THEN THE App SHALL display an error and SHALL NOT add the duplicate.

### Requirement 10: Transaction Sorting (Optional)

**User Story:** As a user, I want to sort my transactions so that I can find the highest-spend items or group by category quickly.

#### Acceptance Criteria

10.1 WHERE sorting is supported, THE App SHALL provide a sort control offering at minimum "Sort by Amount (high to low)", "Sort by Amount (low to high)", and "Sort by Category (A–Z)" options.

10.2 WHERE sorting is supported, WHEN the user changes the sort selection, THE App SHALL re-render the transaction list in the chosen order immediately.

10.3 WHERE sorting is supported, THE sort control SHALL NOT affect the stored order of transactions in Local Storage; sorting is a display-only operation.

### Requirement 11: Dark/Light Mode Toggle (Optional)

**User Story:** As a user, I want to switch between dark and light mode so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

11.1 WHERE a dark/light mode toggle is provided, THE App SHALL display a clearly labelled toggle control that switches between Light Mode and Dark Mode.

11.2 WHERE a dark/light mode toggle is provided, WHEN the user activates the toggle, THE App SHALL apply the corresponding colour scheme to the entire page immediately without a reload.

11.3 WHERE a dark/light mode toggle is provided, THE App SHALL persist the user's last selected mode to Local Storage and restore it on page load.

11.4 WHERE a dark/light mode toggle is provided, THE App SHALL default to Light Mode when no persisted preference exists.
