import { store } from "../core/store.js";
import { escapeHtml, money } from "../core/helpers.js";

const chartInstances = {
  monthlySales: null,
  topProducts: null,
  categoryChart: null
};

let currentRange = "all";

export function analyticsView() {
  const transactions = getFilteredTransactions(currentRange);
  const summary = calculateSummary(transactions);
  const hasData = transactions.length > 0;

  return `
    <section class="panel analytics-shell">
      <div class="panel-head"><h2>Analitik Penjualan</h2></div>
      <p class="feature-help">Pantau performa bisnis dengan ringkasan dan grafik yang diperbarui otomatis.</p>

      <div class="analytics-filters" role="toolbar" aria-label="Filter periode">
        ${["today", "week", "month", "year", "all"].map((range) => `
          <button class="filter-chip ${currentRange === range ? "active" : ""}" data-range="${range}">${getRangeLabel(range)}</button>
        `).join("")}
      </div>

      <div class="stats analytics-stats">
        ${card("Total Penjualan", money(summary.sales), `${summary.count} transaksi`)}
        ${card("Total Transaksi", summary.count, "Transaksi tersimpan")}
        ${card("Produk Terlaris", summary.topProduct.name || "-", `${summary.topProduct.qty || 0} terjual`)}
        ${card("Kategori Terlaris", summary.topCategory.name || "-", `${summary.topCategory.qty || 0} terjual`)}
      </div>

      ${hasData ? `
        <div class="analytics-grid">
          <article class="panel chart-card">
            <div class="chart-card-head">
              <h3>Grafik Penjualan per Bulan</h3>
            </div>
            <div class="chart-wrapper">
              <canvas id="monthlySalesChart"></canvas>
            </div>
          </article>

          <article class="panel chart-card">
            <div class="chart-card-head">
              <h3>Grafik Produk Terlaris</h3>
            </div>
            <div class="chart-wrapper chart-wrapper-tall">
              <canvas id="topProductsChart"></canvas>
            </div>
          </article>

          <article class="panel chart-card chart-card-wide">
            <div class="chart-card-head">
              <h3>Grafik Kategori Produk Terlaris</h3>
            </div>
            <div class="chart-wrapper chart-wrapper-pie">
              <canvas id="categoryChart"></canvas>
            </div>
          </article>
        </div>
      ` : `
        <div class="analytics-empty">
          <div class="analytics-empty-icon">📊</div>
          <h3>Belum ada data penjualan.</h3>
          <p>Transaksi yang tersimpan akan tampil di sini secara otomatis.</p>
        </div>
      `}
    </section>
  `;
}

export function bindAnalytics(render) {
  document.querySelectorAll("[data-range]").forEach((button) => {
    button.onclick = () => {
      currentRange = button.dataset.range || "all";
      render("analytics");
    };
  });

  const refreshCharts = () => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => initializeCharts(currentRange));
    });
  };

  if (window.__analyticsRefreshHandler) {
    window.removeEventListener("app:data-changed", window.__analyticsRefreshHandler);
  }
  window.__analyticsRefreshHandler = refreshCharts;
  window.addEventListener("app:data-changed", window.__analyticsRefreshHandler);

  refreshCharts();
}

function initializeCharts(range) {
  destroyCharts();
  if (typeof window.Chart !== "function") return;

  const transactions = getFilteredTransactions(range);
  const monthlySalesCanvas = document.getElementById("monthlySalesChart");
  const topProductsCanvas = document.getElementById("topProductsChart");
  const categoryCanvas = document.getElementById("categoryChart");

  if (!transactions.length) {
    showEmptyChartState("monthlySalesChart");
    showEmptyChartState("topProductsChart");
    showEmptyChartState("categoryChart");
    return;
  }

  const monthlyData = getMonthlyData(transactions);
  if (monthlySalesCanvas && monthlyData.labels.length && monthlyData.data.some((value) => Number(value) > 0)) {
    renderMonthlySalesChart(monthlySalesCanvas, monthlyData);
  } else {
    showEmptyChartState("monthlySalesChart");
  }

  const topProducts = getTopProducts(transactions, 10);
  if (topProductsCanvas && topProducts.length) {
    renderTopProductsChart(topProductsCanvas, topProducts);
  } else {
    showEmptyChartState("topProductsChart");
  }

  const categories = getCategoryData(transactions);
  if (categoryCanvas && categories.length) {
    renderCategoryChart(categoryCanvas, categories);
  } else {
    showEmptyChartState("categoryChart");
  }
}

function showEmptyChartState(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const wrapper = canvas.closest(".chart-wrapper");
  if (!wrapper) return;
  wrapper.innerHTML = '<div class="empty-state">Belum ada data penjualan.</div>';
}

function destroyCharts() {
  Object.values(chartInstances).forEach((chart) => chart?.destroy());
  chartInstances.monthlySales = null;
  chartInstances.topProducts = null;
  chartInstances.categoryChart = null;
}

function getFilteredTransactions(range) {
  const allTrx = store.data.transactions.filter((trx) => trx.orderStatus !== "Dibatalkan");
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  return allTrx.filter((trx) => {
    const createdAt = new Date(trx.createdAt || trx.created_at || trx.date || Date.now());
    switch (range) {
      case "today":
        return createdAt >= today;
      case "week":
        return createdAt >= startOfWeek;
      case "month":
        return createdAt >= startOfMonth;
      case "year":
        return createdAt >= startOfYear;
      default:
        return true;
    }
  });
}

function calculateSummary(transactions) {
  const sales = transactions.reduce((total, trx) => total + (Number(trx.total) || 0), 0);
  const productMap = {};
  const categoryMap = {};
  const productLookup = {};

  (store.data.products || []).forEach((prod) => {
    productLookup[prod.id] = prod;
  });

  transactions.forEach((trx) => {
    (trx.items || []).forEach((item) => {
      const name = item.name || "Unknown";
      const qty = Number(item.qty) || 1;
      productMap[name] = (productMap[name] || 0) + qty;

      const product = productLookup[item.productId];
      const category = product?.category || item.category || "Uncategorized";
      categoryMap[category] = (categoryMap[category] || 0) + qty;
    });
  });

  const topProduct = Object.entries(productMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)[0] || { name: "-", qty: 0 };

  const topCategory = Object.entries(categoryMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)[0] || { name: "-", qty: 0 };

  return {
    count: transactions.length,
    sales,
    topProduct,
    topCategory
  };
}

function getMonthlyData(transactions) {
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const totals = monthNames.reduce((acc, _, index) => {
    acc[index] = 0;
    return acc;
  }, {});

  transactions.forEach((trx) => {
    const date = new Date(trx.createdAt || trx.created_at || trx.date || Date.now());
    const month = date.getMonth();
    totals[month] += Number(trx.total) || 0;
  });

  return {
    labels: monthNames,
    data: monthNames.map((_, index) => totals[index])
  };
}

function getTopProducts(transactions, limit = 10) {
  const map = {};
  transactions.forEach((trx) => {
    (trx.items || []).forEach((item) => {
      const name = item.name || "Unknown";
      map[name] = (map[name] || 0) + (Number(item.qty) || 1);
    });
  });

  return Object.entries(map)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

function getCategoryData(transactions) {
  const map = {};
  const productLookup = {};

  (store.data.products || []).forEach((prod) => {
    productLookup[prod.id] = prod;
  });

  transactions.forEach((trx) => {
    (trx.items || []).forEach((item) => {
      const product = productLookup[item.productId];
      const category = product?.category || item.category || "Uncategorized";
      map[category] = (map[category] || 0) + (Number(item.qty) || 1);
    });
  });

  return Object.entries(map)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty);
}

function renderMonthlySalesChart(canvas, data) {
  if (chartInstances.monthlySales) chartInstances.monthlySales.destroy();

  chartInstances.monthlySales = new window.Chart(canvas.getContext("2d"), {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [{
        label: "Total Penjualan (Rp)",
        data: data.data,
        borderColor: "#16805c",
        backgroundColor: "rgba(22, 128, 92, 0.12)",
        borderWidth: 2,
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: "#16805c"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: getChartTextColor() } },
        tooltip: {
          callbacks: {
            label: (context) => money(context.parsed.y)
          },
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          titleColor: "#fff",
          bodyColor: "#fff"
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            color: getChartTextColor(),
            callback: (value) => `Rp ${Number(value).toLocaleString("id-ID")}`
          },
          grid: { color: getChartGridColor() }
        },
        x: {
          ticks: { color: getChartTextColor() },
          grid: { color: getChartGridColor() }
        }
      }
    }
  });
}

function renderTopProductsChart(canvas, products) {
  if (chartInstances.topProducts) chartInstances.topProducts.destroy();

  chartInstances.topProducts = new window.Chart(canvas.getContext("2d"), {
    type: "bar",
    data: {
      labels: products.map((item) => item.name),
      datasets: [{
        label: "Jumlah Terjual",
        data: products.map((item) => item.qty),
        backgroundColor: "#16805c",
        borderColor: "#0f5a42",
        borderWidth: 1,
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => `${context.parsed.y} pcs`
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { color: getChartTextColor() },
          grid: { color: getChartGridColor() }
        },
        x: {
          ticks: { color: getChartTextColor() },
          grid: { color: "transparent" }
        }
      }
    }
  });
}

function renderCategoryChart(canvas, categories) {
  if (chartInstances.categoryChart) chartInstances.categoryChart.destroy();

  const colors = ["#16805c", "#ff9f43", "#3498db", "#e74c3c", "#9b59b6", "#1abc9c", "#34495e", "#f39c12"];

  chartInstances.categoryChart = new window.Chart(canvas.getContext("2d"), {
    type: "pie",
    data: {
      labels: categories.map((item) => item.name),
      datasets: [{
        data: categories.map((item) => item.qty),
        backgroundColor: colors.slice(0, categories.length),
        borderColor: "#fff",
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: getChartTextColor(), padding: 12 }
        },
        tooltip: {
          callbacks: {
            label: (context) => `${context.label}: ${context.parsed} pcs (${((context.parsed / context.dataset.data.reduce((a, b) => a + b, 0)) * 100).toFixed(1)}%)`
          }
        }
      }
    }
  });
}

function getRangeLabel(range) {
  switch (range) {
    case "today": return "Hari Ini";
    case "week": return "Minggu Ini";
    case "month": return "Bulan Ini";
    case "year": return "Tahun Ini";
    default: return "Semua Data";
  }
}

function getChartTextColor() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark" || window.matchMedia("(prefers-color-scheme: dark)").matches;
  return isDark ? "#e5e7eb" : "#333333";
}

function getChartGridColor() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark" || window.matchMedia("(prefers-color-scheme: dark)").matches;
  return isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)";
}

function card(label, value, hint) {
  const icon = String(label || "").trim().split(" ")[0].slice(0, 2).toUpperCase();
  return `
    <article class="stat-card">
      <div class="stat-icon">${icon}</div>
      <div class="stat-body"><small>${escapeHtml(label)}</small><strong>${value}</strong><span>${escapeHtml(hint || "")}</span></div>
    </article>
  `;
}
