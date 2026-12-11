// --- Data Layer ---

const STORAGE_KEY_TX    = 'ebv_transactions';
const STORAGE_KEY_CATS  = 'ebv_categories';
const STORAGE_KEY_THEME = 'ebv_theme';

const DEFAULT_CATS = ['Food', 'Transport', 'Fun'];

let transactions = [];
let categories   = [];
let sortMode     = 'none';

function loadData() {
  try {
    const rawTx   = localStorage.getItem(STORAGE_KEY_TX);
    const rawCats = localStorage.getItem(STORAGE_KEY_CATS);

    const parsedTx   = JSON.parse(rawTx);
    const parsedCats = JSON.parse(rawCats);

    transactions = Array.isArray(parsedTx)   ? parsedTx   : [];
    categories   = Array.isArray(parsedCats) && parsedCats.length > 0
                     ? parsedCats
                     : [...DEFAULT_CATS];
  } catch {
    transactions = [];
    categories   = [...DEFAULT_CATS];
  }

  // Apply persisted theme (defaults to 'light' when absent)
  const savedTheme = localStorage.getItem(STORAGE_KEY_THEME) || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Sync the toggle button label to the current theme
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.textContent = savedTheme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY_TX, JSON.stringify(transactions));
}

function saveCats() {
  localStorage.setItem(STORAGE_KEY_CATS, JSON.stringify(categories));
}

// --- Rendering ---

function populateCatSelect() {
  const catSelect = document.getElementById('category');
  if (!catSelect) return;

  // Rebuild the category dropdown from the current categories array
  catSelect.innerHTML = '';
  categories.forEach(function (cat) {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat;
    catSelect.appendChild(option);
  });
  // The sort select (#sort-select) uses only its own static HTML options — not touched here.
}

function updateBalance() {
  const total = transactions.reduce(function (sum, t) {
    return sum + t.amount;
  }, 0);

  const balanceEl = document.getElementById('total-balance');
  if (balanceEl) {
    balanceEl.textContent = '$' + total.toFixed(2);
  }
}

function renderList() {
  const listEl = document.getElementById('transaction-list');
  if (!listEl) return;

  if (transactions.length === 0) {
    listEl.innerHTML = '<li><p class="empty-state">No transactions yet.</p></li>';
    return;
  }

  // Shallow copy so sorting never mutates the source array (Requirement 10.3)
  const sorted = transactions.slice();

  if (sortMode === 'amount-desc') {
    sorted.sort(function (a, b) { return b.amount - a.amount; });
  } else if (sortMode === 'amount-asc') {
    sorted.sort(function (a, b) { return a.amount - b.amount; });
  } else if (sortMode === 'category-asc') {
    sorted.sort(function (a, b) {
      return a.category.localeCompare(b.category);
    });
  }
  // 'none' → insertion order, no sort needed

  listEl.innerHTML = sorted.map(function (t) {
    return (
      '<li class="transaction-item">' +
        '<span class="tx-name">' + escapeHtml(t.name) + '</span>' +
        '<span class="tx-amount">$' + t.amount.toFixed(2) + '</span>' +
        '<span class="tx-category">' + escapeHtml(t.category) + '</span>' +
        '<button class="delete-btn" data-id="' + t.id + '" aria-label="Delete ' + escapeHtml(t.name) + '">✕</button>' +
      '</li>'
    );
  }).join('');
}

// Escapes special HTML characters to prevent XSS when inserting user text into innerHTML.
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// --- Chart ---

// Colour palette for pie segments (8 colours to cover built-in + custom categories)
const CHART_COLORS = [
  '#6366f1', // indigo
  '#f59e0b', // amber
  '#10b981', // emerald
  '#ef4444', // red
  '#3b82f6', // blue
  '#f97316', // orange
  '#8b5cf6', // violet
  '#14b8a6', // teal
];

let chart = null;

function initChart() {
  const canvas = document.getElementById('chart');
  if (!canvas) return;

  chart = new Chart(canvas, {
    type: 'pie',
    data: {
      labels: [],
      datasets: [
        {
          data: [],
          backgroundColor: CHART_COLORS,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom',
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              const label = context.label || '';
              const value = context.parsed;
              return label + ': $' + value.toFixed(2);
            },
          },
        },
      },
    },
  });
}

function updateChart() {
  if (!chart) return;

  if (transactions.length === 0) {
    // Empty state: pass empty arrays so Chart.js renders a blank canvas (Requirement 4.3)
    chart.data.labels = [];
    chart.data.datasets[0].data = [];
    chart.update();
    return;
  }

  // Aggregate transaction amounts by category (Requirement 4.1)
  const totals = {};
  transactions.forEach(function (t) {
    if (totals[t.category] === undefined) {
      totals[t.category] = 0;
    }
    totals[t.category] += t.amount;
  });

  // Only include categories with at least one transaction
  const labels = Object.keys(totals);
  const data   = labels.map(function (cat) { return totals[cat]; });

  chart.data.labels              = labels;
  chart.data.datasets[0].data   = data;
  chart.update();
}

// --- Rendering (orchestrator) ---

function render() {
  updateBalance();
  renderList();
  updateChart();
}

// --- Event Handlers ---

// Delegated click handler on #transaction-list for .delete-btn (Requirements 2.3, 5.2)
function handleDeleteClick(event) {
  if (!event.target.classList.contains('delete-btn')) return;

  const id = event.target.dataset.id;
  transactions = transactions.filter(function (t) { return t.id !== id; });
  saveData();
  render();
}

// Submit handler for #expense-form (Requirements 1.2, 1.3, 5.1)
function handleExpenseFormSubmit(event) {
  event.preventDefault();

  const form      = event.target;
  const nameInput = document.getElementById('item-name');
  const amountInput = document.getElementById('amount');
  const categoryInput = document.getElementById('category');
  const formError = document.getElementById('form-error');

  const name     = nameInput.value.trim();
  const amountRaw = amountInput.value.trim();
  const amount   = parseFloat(amountRaw);
  const category = categoryInput.value;

  // Validation: reject empty name, empty/non-numeric amount, or amount ≤ 0
  if (name === '') {
    formError.textContent = 'Item Name is required.';
    nameInput.focus();
    return;
  }
  if (amountRaw === '' || isNaN(amount) || amount <= 0) {
    formError.textContent = 'Please enter a valid amount greater than 0.';
    amountInput.focus();
    return;
  }

  // Clear any previous error
  formError.textContent = '';

  // Create and store the new transaction
  const transaction = {
    id:       crypto.randomUUID(),
    name:     name,
    amount:   amount,
    category: category,
  };

  transactions.push(transaction);
  saveData();
  render();

  // Reset form fields and return focus to Item Name
  form.reset();
  nameInput.focus();
}

// Submit handler for #category-form (Requirements 9.2, 9.3)
function handleCategoryFormSubmit(event) {
  event.preventDefault();

  const catInput = document.getElementById('custom-cat-name');
  const catError = document.getElementById('cat-error');

  const name = catInput.value.trim();

  // Validation: reject empty name
  if (name === '') {
    catError.textContent = 'Category name is required.';
    catInput.focus();
    return;
  }

  // Validation: reject duplicates (case-insensitive, Requirement 9.3)
  const nameLower = name.toLowerCase();
  const isDuplicate = categories.some(function (cat) {
    return cat.toLowerCase() === nameLower;
  });
  if (isDuplicate) {
    catError.textContent = 'Category already exists.';
    catInput.focus();
    return;
  }

  // Clear any previous error
  catError.textContent = '';

  // Add the new category and persist it
  categories.push(name);
  saveCats();
  populateCatSelect();

  // Reset the input field
  catInput.value = '';
}

// Change handler for #sort-select (Requirements 10.2, 10.3)
// sortMode is intentionally NOT written to localStorage — sorting is display-only.
function handleSortChange(event) {
  sortMode = event.target.value;
  render();
}

// Click handler for #theme-toggle (Requirements 11.1, 11.2, 11.3, 11.4)
function handleThemeToggle() {
  const current  = document.documentElement.getAttribute('data-theme');
  const newTheme = current === 'dark' ? 'light' : 'dark';

  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem(STORAGE_KEY_THEME, newTheme);

  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.textContent = newTheme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
  }
}

// --- Bootstrap ---

document.addEventListener('DOMContentLoaded', function () {
  loadData();          // restore persisted transactions, categories, and theme
  initChart();         // create the Chart.js instance once
  populateCatSelect(); // fill the category dropdown with all current categories
  render();            // draw the initial state (list, balance, chart)

  // Attach event handlers
  const expenseForm = document.getElementById('expense-form');
  if (expenseForm) {
    expenseForm.addEventListener('submit', handleExpenseFormSubmit);
  }

  const transactionList = document.getElementById('transaction-list');
  if (transactionList) {
    transactionList.addEventListener('click', handleDeleteClick);
  }

  const categoryForm = document.getElementById('category-form');
  if (categoryForm) {
    categoryForm.addEventListener('submit', handleCategoryFormSubmit);
  }

  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', handleSortChange);
  }

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', handleThemeToggle);
  }
});
