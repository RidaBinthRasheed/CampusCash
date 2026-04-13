/* =============================================
   CAMPUSCASH v1 — script.js
   Features: Add/Delete transactions,
   SVG donut chart, Smart tips,
   Progress bar, localStorage
============================================= */

// ── STATE ────────────────────────────────────
let transactions = JSON.parse(localStorage.getItem('cc_transactions')) || [];
let currentType  = 'income';

const CATEGORY_ICONS = {
  'Scholarship':  '🎓',
  'Part-time Job':'💼',
  'Allowance':    '👨‍👩‍👧',
  'Freelance':    '💻',
  'Other Income': '💰',
  'Food':         '🍛',
  'Rent':         '🏠',
  'Transport':    '🚌',
  'Books':        '📚',
  'Internet':     '📶',
  'Entertainment':'🎮',
  'Health':       '💊',
  'Clothing':     '👗',
  'Other Expense':'📦'
};

const CHART_COLORS = [
  '#a259ff','#3dffa0','#ff5e7e','#ffe04b',
  '#7eb8ff','#ff9f43','#54a0ff','#ff6b9d',
  '#00d2d3','#ffd32a'
];

// ── INIT ─────────────────────────────────────
window.addEventListener('DOMContentLoaded', function () {
  // Set today's date in the date field
  document.getElementById('date').valueAsDate = new Date();

  // Show current month in header
  document.getElementById('currentMonth').textContent =
    new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  renderAll();
});

// ── SET INCOME / EXPENSE TYPE ─────────────────
function setType(type) {
  currentType = type;
  document.getElementById('btnIncome').classList.toggle('active', type === 'income');
  document.getElementById('btnExpense').classList.toggle('active', type === 'expense');
}

// ── ADD TRANSACTION ───────────────────────────
function addTransaction() {
  var desc     = document.getElementById('desc').value.trim();
  var amount   = parseFloat(document.getElementById('amount').value);
  var category = document.getElementById('category').value;
  var date     = document.getElementById('date').value;
  var errEl    = document.getElementById('formError');

  // Validation
  if (!desc) {
    errEl.textContent = '⚠ Please enter a description.';
    return;
  }
  if (!amount || amount <= 0) {
    errEl.textContent = '⚠ Enter a valid amount greater than 0.';
    return;
  }
  if (!category) {
    errEl.textContent = '⚠ Please select a category.';
    return;
  }
  if (!date) {
    errEl.textContent = '⚠ Please pick a date.';
    return;
  }
  errEl.textContent = '';

  // Create transaction object
  var txn = {
    id:       Date.now(),
    type:     currentType,
    desc:     desc,
    amount:   amount,
    category: category,
    date:     date
  };

  // Add to front of array
  transactions.unshift(txn);
  saveToStorage();
  renderAll();

  // Show toast
  if (currentType === 'income') {
    showToast('✅ Income of ₹' + formatNumber(amount) + ' added!');
  } else {
    showToast('📤 Expense of ₹' + formatNumber(amount) + ' recorded.');
  }

  // Clear form fields
  document.getElementById('desc').value     = '';
  document.getElementById('amount').value   = '';
  document.getElementById('category').value = '';
  document.getElementById('date').valueAsDate = new Date();
}

// ── DELETE TRANSACTION ────────────────────────
function deleteTransaction(id) {
  transactions = transactions.filter(function (t) { return t.id !== id; });
  saveToStorage();
  renderAll();
  showToast('🗑 Transaction removed.');
}

// ── SAVE TO LOCALSTORAGE ──────────────────────
function saveToStorage() {
  localStorage.setItem('cc_transactions', JSON.stringify(transactions));
}

// ── RESET ALL ────────────────────────────────
function resetAll() {
  if (!confirm('Reset all transactions? This cannot be undone.')) return;
  transactions = [];
  saveToStorage();
  renderAll();
  showToast('🔄 All data cleared.');
}

// ── RENDER ALL ────────────────────────────────
function renderAll() {
  renderSummary();
  renderProgress();
  renderTransactions();
  renderDonutChart();
  renderTips();
  renderCategoryFilter();
}

// ── SUMMARY CARDS ─────────────────────────────
function renderSummary() {
  var income   = getTotal('income');
  var expenses = getTotal('expense');
  var balance  = income - expenses;
  var rate     = income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;

  document.getElementById('totalIncome').textContent   = '₹' + formatNumber(income);
  document.getElementById('totalExpenses').textContent = '₹' + formatNumber(expenses);
  document.getElementById('savingsRate').textContent   = Math.max(0, rate) + '%';

  // Balance (handle negative)
  if (balance < 0) {
    document.getElementById('balance').textContent = '-₹' + formatNumber(Math.abs(balance));
  } else {
    document.getElementById('balance').textContent = '₹' + formatNumber(balance);
  }

  // Balance card colour
  var balCard = document.getElementById('balanceCard');
  balCard.classList.remove('danger', 'safe');
  if (balance < 0) {
    balCard.classList.add('danger');
  } else if (balance > 0) {
    balCard.classList.add('safe');
  }
}

// ── PROGRESS BAR ──────────────────────────────
function renderProgress() {
  var income   = getTotal('income');
  var expenses = getTotal('expense');
  var pct      = income > 0 ? Math.min(Math.round((expenses / income) * 100), 100) : 0;

  document.getElementById('progressFill').style.width   = pct + '%';
  document.getElementById('progressPercent').textContent = pct + '%';

  var fill = document.getElementById('progressFill');
  if (pct > 65) {
    fill.classList.add('warning');
  } else {
    fill.classList.remove('warning');
  }

  var tip = document.getElementById('progressTip');
  if (income === 0) {
    tip.textContent = 'Add your income to start tracking your budget.';
  } else if (pct <= 50) {
    tip.textContent = '🟢 Great! You\'ve used ' + pct + '% of your income. Keep it up!';
  } else if (pct <= 75) {
    tip.textContent = '🟡 Heads up — you\'ve spent ' + pct + '% of your income. Watch your spending!';
  } else if (pct < 100) {
    tip.textContent = '🔴 Warning: ' + pct + '% used. Try to cut back on non-essentials!';
  } else {
    tip.textContent = '🚨 You have exceeded your income! Review your expenses immediately.';
  }
}

// ── TRANSACTIONS LIST ─────────────────────────
function renderTransactions() {
  var filterType = document.getElementById('filterType').value;
  var filterCat  = document.getElementById('filterCat').value;
  var list       = document.getElementById('transactionsList');

  var filtered = transactions;

  if (filterType !== 'all') {
    filtered = filtered.filter(function (t) { return t.type === filterType; });
  }
  if (filterCat !== 'all') {
    filtered = filtered.filter(function (t) { return t.category === filterCat; });
  }

  if (filtered.length === 0) {
    list.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-icon">📋</div>' +
        '<p>No transactions found.<br/>Try adjusting filters or add new entries!</p>' +
      '</div>';
    return;
  }

  var html = '';
  for (var i = 0; i < filtered.length; i++) {
    var t    = filtered[i];
    var icon = CATEGORY_ICONS[t.category] || '💳';
    var sign = t.type === 'income' ? '+' : '−';

    html +=
      '<div class="txn-item">' +
        '<div class="txn-icon">' + icon + '</div>' +
        '<div class="txn-body">' +
          '<div class="txn-desc">' + escapeHtml(t.desc) + '</div>' +
          '<div class="txn-meta">' + t.category + '</div>' +
        '</div>' +
        '<div class="txn-right">' +
          '<div class="txn-amount ' + t.type + '">' +
            sign + '₹' + formatNumber(t.amount) +
          '</div>' +
          '<span class="txn-date">' + formatDate(t.date) + '</span>' +
        '</div>' +
        '<button class="btn-delete" onclick="deleteTransaction(' + t.id + ')">✕</button>' +
      '</div>';
  }

  list.innerHTML = html;
}

// ── CATEGORY FILTER DROPDOWN ──────────────────
function renderCategoryFilter() {
  var sel     = document.getElementById('filterCat');
  var current = sel.value;
  var cats    = [];

  for (var i = 0; i < transactions.length; i++) {
    if (cats.indexOf(transactions[i].category) === -1) {
      cats.push(transactions[i].category);
    }
  }
  cats.sort();

  var html = '<option value="all">All Categories</option>';
  for (var j = 0; j < cats.length; j++) {
    var icon = CATEGORY_ICONS[cats[j]] || '';
    html += '<option value="' + cats[j] + '">' + icon + ' ' + cats[j] + '</option>';
  }
  sel.innerHTML = html;

  // Restore previous selection if still valid
  if (cats.indexOf(current) !== -1) {
    sel.value = current;
  }
}

// ── SVG DONUT CHART ───────────────────────────
function renderDonutChart() {
  var svg    = document.getElementById('donutSvg');
  var legend = document.getElementById('legend');

  // Only show expense categories
  var expenses = transactions.filter(function (t) { return t.type === 'expense'; });

  if (expenses.length === 0) {
    svg.innerHTML =
      '<circle cx="100" cy="100" r="70" fill="none" stroke="#2a2a3a" stroke-width="28"/>' +
      '<text x="100" y="96" text-anchor="middle" class="donut-center-label" transform="rotate(90,100,100)">No data</text>' +
      '<text x="100" y="114" text-anchor="middle" class="donut-center-sub" transform="rotate(90,100,100)">yet</text>';
    legend.innerHTML = '';
    return;
  }

  // Group by category
  var catTotals = {};
  for (var i = 0; i < expenses.length; i++) {
    var cat = expenses[i].category;
    catTotals[cat] = (catTotals[cat] || 0) + expenses[i].amount;
  }

  var total   = 0;
  var entries = [];
  for (var key in catTotals) {
    if (catTotals.hasOwnProperty(key)) {
      entries.push([key, catTotals[key]]);
      total += catTotals[key];
    }
  }
  // Sort by value descending
  entries.sort(function (a, b) { return b[1] - a[1]; });

  // Draw SVG segments
  var r       = 70;
  var cx      = 100;
  var cy      = 100;
  var strokeW = 28;
  var circum  = 2 * Math.PI * r;
  var offset  = 0;
  var segments = '';

  for (var s = 0; s < entries.length; s++) {
    var pct   = entries[s][1] / total;
    var dash  = pct * circum;
    var gap   = circum - dash;
    var color = CHART_COLORS[s % CHART_COLORS.length];

    segments +=
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"' +
        ' fill="none"' +
        ' stroke="' + color + '"' +
        ' stroke-width="' + strokeW + '"' +
        ' stroke-dasharray="' + dash.toFixed(2) + ' ' + gap.toFixed(2) + '"' +
        ' stroke-dashoffset="' + (-offset).toFixed(2) + '"' +
        ' style="transition:stroke-dasharray 0.5s ease"/>';
    offset += dash;
  }

  // Centre label
  var topCat = entries[0][0];
  var topPct = Math.round((entries[0][1] / total) * 100);

  svg.innerHTML = segments +
    '<text x="100" y="94" text-anchor="middle" class="donut-center-label"' +
      ' transform="rotate(90,100,100)" font-size="11">' + topCat + '</text>' +
    '<text x="100" y="112" text-anchor="middle" class="donut-center-sub"' +
      ' transform="rotate(90,100,100)">' + topPct + '%</text>';

  // Legend
  var legendHtml = '';
  for (var l = 0; l < entries.length; l++) {
    var lColor = CHART_COLORS[l % CHART_COLORS.length];
    legendHtml +=
      '<div class="legend-item">' +
        '<div class="legend-dot" style="background:' + lColor + '"></div>' +
        '<span>' + (CATEGORY_ICONS[entries[l][0]] || '') + ' ' +
          entries[l][0] + ' — ₹' + formatNumber(entries[l][1]) + '</span>' +
      '</div>';
  }
  legend.innerHTML = legendHtml;
}

// ── SMART TIPS ────────────────────────────────
function renderTips() {
  var income   = getTotal('income');
  var expenses = getTotal('expense');
  var balance  = income - expenses;
  var pct      = income > 0 ? (expenses / income) * 100 : 0;

  var catTotals = {};
  var expList   = transactions.filter(function (t) { return t.type === 'expense'; });
  for (var i = 0; i < expList.length; i++) {
    catTotals[expList[i].category] = (catTotals[expList[i].category] || 0) + expList[i].amount;
  }

  var tips = [];

  if (income === 0) {
    tips.push({ cls: 'tip-neutral', msg: '📝 Start by logging your income — scholarship, allowance, or part-time earnings.' });
    tips.push({ cls: 'tip-neutral', msg: '🎯 Set a monthly budget goal and track against it.' });
    tips.push({ cls: 'tip-neutral', msg: '💡 The 50/30/20 rule: 50% needs, 30% wants, 20% savings.' });
  } else {
    var rate = Math.round((balance / income) * 100);
    if (balance > 0) {
      if (rate >= 20) {
        tips.push({ cls: 'tip-good', msg: '🌟 Excellent! You are saving ' + rate + '% of your income. Consider a recurring deposit.' });
      } else {
        tips.push({ cls: 'tip-warning', msg: '📊 You are saving ' + rate + '%. Try to reach 20% — cut one small expense daily.' });
      }
    } else {
      tips.push({ cls: 'tip-danger', msg: '🚨 You are overspending by ₹' + formatNumber(Math.abs(balance)) + '. Review non-essential expenses.' });
    }

    if (catTotals['Entertainment'] && (catTotals['Entertainment'] / income) > 0.15) {
      tips.push({ cls: 'tip-warning', msg: '🎮 Entertainment is ' + Math.round((catTotals['Entertainment']/income)*100) + '% of income. Try free alternatives!' });
    }
    if (catTotals['Food'] && (catTotals['Food'] / income) > 0.35) {
      tips.push({ cls: 'tip-warning', msg: '🍛 Food expenses are high. Try sharing mess subscriptions or cooking in hostel.' });
    }
    if (catTotals['Transport'] && (catTotals['Transport'] / income) > 0.1) {
      tips.push({ cls: 'tip-neutral', msg: '🚌 Consider monthly bus passes or carpooling to reduce travel costs.' });
    }
    if (pct < 40) {
      tips.push({ cls: 'tip-good', msg: '✅ You have only used ' + Math.round(pct) + '% of income — great month ahead!' });
    }
    tips.push({ cls: 'tip-neutral', msg: '📚 Buy second-hand textbooks or use library resources to cut book costs.' });
  }

  var tipsEl = document.getElementById('tipsList');
  var html   = '';
  var show   = tips.slice(0, 4);
  for (var j = 0; j < show.length; j++) {
    html += '<div class="tip-item ' + show[j].cls + '">' + show[j].msg + '</div>';
  }
  tipsEl.innerHTML = html;
}

// ── HELPER: Get total by type ──────────────────
function getTotal(type) {
  return transactions
    .filter(function (t) { return t.type === type; })
    .reduce(function (sum, t) { return sum + t.amount; }, 0);
}

// ── HELPER: Format number with commas ─────────
function formatNumber(n) {
  return Math.round(n).toLocaleString('en-IN');
}

// ── HELPER: Format date string ────────────────
function formatDate(dateStr) {
  if (!dateStr) return '';
  var d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ── HELPER: Escape HTML to prevent XSS ────────
function escapeHtml(str) {
  var div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ── HELPER: Show toast notification ───────────
function showToast(msg) {
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(function () { t.classList.remove('show'); }, 2800);
}