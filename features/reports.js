import { store, saveData, addActivity } from "../core/store.js";
import { escapeHtml, formatDate, money, todayKey, uid } from "../core/helpers.js";

// Store for Chart.js instances to prevent memory leaks
const chartInstances = {
  monthlySales: null,
  topProducts: null,
  categoryChart: null
};

export function reportsView() {
  const today = todayKey();
  const todayTrx = getReportTransactions(today);
  const allTrx = store.data.transactions.filter((trx) => trx.orderStatus !== "Dibatalkan");
  const summary = makeSummary(allTrx);
  const daily = makeSummary(todayTrx);
  const closedToday = store.data.cashClosings.find((row) => row.dateKey === today);

  // Calculate analytics
  const analytics = calculateAnalytics(allTrx);

  return `
    <div class="stats">
      ${card("Penjualan Hari Ini", money(daily.sales), `${daily.count} transaksi`)}
      ${card("Laba Hari Ini", money(daily.profit), "Dari HPP produk")}
      ${card("Total Penjualan", money(summary.sales), `${summary.count} transaksi`)}
      ${card("Total Laba", money(summary.profit), "Sebelum biaya usaha")}
    </div>
    <section class="panel">
      <div class="panel-head"><h2>Tutup Kas Harian</h2><div class="row-actions"><button id="exportExcelButton">Export Excel</button><button id="closeCashButton" class="primary">${closedToday ? "Update Tutup Kas" : "Tutup Kas Hari Ini"}</button></div></div>
      <p class="feature-help">Dipakai di akhir hari untuk mencocokkan uang tunai, QRIS, transaksi, pengeluaran, dan laba.</p>
      <div class="stats compact-stats">
        ${card("Tunai Hari Ini", money(daily.cash), "Cocokkan dengan laci kas")}
        ${card("QRIS Hari Ini", money(daily.qris), "Cocokkan dengan rekening/QRIS")}
        ${card("Biaya Hari Ini", money(expensesToday()), "Pengeluaran usaha")}
        ${card("Laba Bersih Hari Ini", money(daily.profit - expensesToday()), "Laba kotor dikurangi biaya")}
      </div>
      ${closedToday ? `<div class="result-box">Tutup kas terakhir: tunai fisik ${money(closedToday.cashCounted)} | selisih ${money(closedToday.difference)} | catatan: ${escapeHtml(closedToday.note || "-")}</div>` : ""}
    </section>

    <!-- Analytics Section -->
    <section class="panel analytics-section">
      <div class="panel-head"><h2>Analitik Penjualan</h2></div>
      <p class="feature-help">Grafik dan statistik penjualan untuk membantu analisis bisnis.</p>

      <!-- Analytics Summary Cards -->
      <div class="stats compact-stats">
        ${card("Total Penjualan", money(summary.sales), `${summary.count} transaksi`)}
        ${card("Total Produk", analytics.totalProductsSold, `${analytics.uniqueProducts} produk`)}
        ${card("Produk Terlaris", analytics.topProduct.name || "-", `${analytics.topProduct.qty} terjual`)}
        ${card("Kategori Terlaris", analytics.topCategory.name || "-", `${analytics.topCategory.qty} terjual`)}
      </div>

      <!-- Monthly Sales Chart -->
      <div class="chart-container">
        <h3>Grafik Penjualan per Bulan</h3>
        ${allTrx.length > 0 ? `
          <div class="chart-wrapper" style="position: relative; height: 300px; margin: 20px 0;">
            <canvas id="monthlySalesChart"></canvas>
          </div>
        ` : `<div class="empty-state">Tidak ada data penjualan.</div>`}
      </div>

      <!-- Top Products Chart -->
      <div class="chart-container">
        <h3>Grafik Produk Terlaris</h3>
        ${allTrx.length > 0 ? `
          <div class="chart-wrapper" style="position: relative; height: 350px; margin: 20px 0;">
            <canvas id="topProductsChart"></canvas>
          </div>
        ` : `<div class="empty-state">Tidak ada data penjualan.</div>`}
      </div>

      <!-- Category Chart -->
      <div class="chart-container">
        <h3>Grafik Kategori Produk Terlaris</h3>
        ${allTrx.length > 0 ? `
          <div class="chart-wrapper" style="position: relative; height: 300px; margin: 20px 0; max-width: 500px;">
            <canvas id="categoryChart"></canvas>
          </div>
        ` : `<div class="empty-state">Tidak ada data penjualan.</div>`}
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h2>Riwayat Transaksi</h2></div>
      <p class="feature-help">Transaksi batal tidak dihitung dalam ringkasan.</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Tanggal</th><th>Pelanggan</th><th>Kasir</th><th>Metode</th><th>Status</th><th>Total</th><th>Laba</th></tr></thead>
          <tbody>
            ${store.data.transactions.slice(0, 100).map((trx) => `
              <tr>
                <td>${formatDate(trx.createdAt)}</td>
                <td>${escapeHtml(trx.customer)}</td>
                <td>${escapeHtml(trx.cashier || "-")}</td>
                <td>${escapeHtml(trx.paymentMethod)}</td>
                <td>${escapeHtml(trx.orderStatus)}</td>
                <td>${money(trx.total)}</td>
                <td>${money(profitOf(trx))}</td>
              </tr>
            `).join("") || `<tr><td colspan="7">Belum ada transaksi.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

export function bindReports(render) {
  document.getElementById("exportExcelButton")?.addEventListener("click", exportExcel);
  document.getElementById("closeCashButton")?.addEventListener("click", () => closeCash(render));

  const refreshCharts = () => {
    window.requestAnimationFrame(() => initializeCharts());
  };

  if (window.__reportsRefreshHandler) {
    window.removeEventListener("app:data-changed", window.__reportsRefreshHandler);
  }
  if (window.__reportsVisibilityHandler) {
    document.removeEventListener("visibilitychange", window.__reportsVisibilityHandler);
  }

  window.__reportsRefreshHandler = refreshCharts;
  window.__reportsVisibilityHandler = () => {
    if (!document.hidden) refreshCharts();
  };

  window.addEventListener("app:data-changed", window.__reportsRefreshHandler);
  document.addEventListener("visibilitychange", window.__reportsVisibilityHandler);

  setTimeout(refreshCharts, 100);
}

function destroyCharts() {
  Object.values(chartInstances).forEach((chart) => chart?.destroy());
  chartInstances.monthlySales = null;
  chartInstances.topProducts = null;
  chartInstances.categoryChart = null;
}

// Initialize all charts
function initializeCharts() {
  destroyCharts();

  const allTrx = store.data.transactions.filter((trx) => trx.orderStatus !== "Dibatalkan");
  const monthlySalesCanvas = document.getElementById("monthlySalesChart");
  const topProductsCanvas = document.getElementById("topProductsChart");
  const categoryCanvas = document.getElementById("categoryChart");

  if (!monthlySalesCanvas && !topProductsCanvas && !categoryCanvas) return;

  if (allTrx.length === 0) return;

  // Monthly Sales Chart
  if (monthlySalesCanvas) {
    const monthlyData = getMonthlyData(allTrx);
    renderMonthlySalesChart(monthlySalesCanvas, monthlyData);
  }

  // Top Products Chart
  if (topProductsCanvas) {
    const topProducts = getTopProducts(allTrx, 10);
    renderTopProductsChart(topProductsCanvas, topProducts);
  }

  // Category Chart
  if (categoryCanvas) {
    const categoryData = getCategoryData(allTrx);
    renderCategoryChart(categoryCanvas, categoryData);
  }
}

// Get monthly sales data
function getMonthlyData(transactions) {
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const monthlyData = {};

  monthNames.forEach((_, idx) => {
    monthlyData[idx] = 0;
  });

  transactions.forEach((trx) => {
    const date = new Date(trx.createdAt);
    const month = date.getMonth();
    monthlyData[month] += Number(trx.total) || 0;
  });

  return {
    labels: monthNames,
    data: monthNames.map((_, idx) => monthlyData[idx])
  };
}

// Get top 10 products
function getTopProducts(transactions, limit = 10) {
  const productMap = {};

  transactions.forEach((trx) => {
    (trx.items || []).forEach((item) => {
      const productName = item.name || "Unknown";
      if (!productMap[productName]) {
        productMap[productName] = 0;
      }
      productMap[productName] += item.qty || 1;
    });
  });

  return Object.entries(productMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

// Get category sales data
function getCategoryData(transactions) {
  const categoryMap = {};

  // Build product lookup from store
  const productLookup = {};
  (store.data.products || []).forEach((prod) => {
    productLookup[prod.id] = prod;
  });

  transactions.forEach((trx) => {
    (trx.items || []).forEach((item) => {
      const product = productLookup[item.productId];
      const category = product?.category || item.category || "Uncategorized";
      if (!categoryMap[category]) {
        categoryMap[category] = 0;
      }
      categoryMap[category] += item.qty || 1;
    });
  });

  return Object.entries(categoryMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty);
}

// Calculate analytics summary
function calculateAnalytics(transactions) {
  let totalProductsSold = 0;
  const uniqueProducts = new Set();
  const categoryMap = {};
  const productMap = {};

  const productLookup = {};
  (store.data.products || []).forEach((prod) => {
    productLookup[prod.id] = prod;
  });

  transactions.forEach((trx) => {
    (trx.items || []).forEach((item) => {
      totalProductsSold += item.qty || 1;
      uniqueProducts.add(item.productId);
      
      const product = productLookup[item.productId];
      const category = product?.category || item.category || "Uncategorized";
      const productName = item.name || "Unknown";

      if (!categoryMap[category]) categoryMap[category] = 0;
      categoryMap[category] += item.qty || 1;

      if (!productMap[productName]) productMap[productName] = 0;
      productMap[productName] += item.qty || 1;
    });
  });

  const topProduct = Object.entries(productMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)[0] || { name: "N/A", qty: 0 };

  const topCategory = Object.entries(categoryMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)[0] || { name: "N/A", qty: 0 };

  return {
    totalProductsSold,
    uniqueProducts: uniqueProducts.size,
    topProduct,
    topCategory
  };
}

// Render monthly sales line chart
function renderMonthlySalesChart(canvas, data) {
  // Destroy previous chart instance
  if (chartInstances.monthlySales) {
    chartInstances.monthlySales.destroy();
  }

  const ctx = canvas.getContext("2d");
  chartInstances.monthlySales = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [
        {
          label: "Total Penjualan (Rp)",
          data: data.data,
          borderColor: "#16805c",
          backgroundColor: "rgba(22, 128, 92, 0.1)",
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointBackgroundColor: "#16805c",
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          pointHoverRadius: 7
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: { color: getChartTextColor() }
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return money(context.parsed.y);
            }
          },
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          titleColor: "#fff",
          bodyColor: "#fff",
          borderColor: "#16805c",
          borderWidth: 1
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            color: getChartTextColor(),
            callback: function (value) {
              return "Rp " + (value / 1000000).toFixed(1) + "M";
            }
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

// Render top products bar chart
function renderTopProductsChart(canvas, products) {
  // Destroy previous chart instance
  if (chartInstances.topProducts) {
    chartInstances.topProducts.destroy();
  }

  const ctx = canvas.getContext("2d");
  chartInstances.topProducts = new Chart(ctx, {
    type: "bar",
    data: {
      labels: products.map((p) => p.name),
      datasets: [
        {
          label: "Jumlah Terjual",
          data: products.map((p) => p.qty),
          backgroundColor: "#16805c",
          borderColor: "#0f5a42",
          borderWidth: 1,
          borderRadius: 4
        }
      ]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (context) {
              return context.parsed.x + " pcs";
            }
          },
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          titleColor: "#fff",
          bodyColor: "#fff",
          borderColor: "#16805c",
          borderWidth: 1
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { color: getChartTextColor() },
          grid: { color: getChartGridColor() }
        },
        y: {
          ticks: { color: getChartTextColor() },
          grid: { drawBorder: false, color: "transparent" }
        }
      }
    }
  });
}

// Render category pie chart
function renderCategoryChart(canvas, categories) {
  // Destroy previous chart instance
  if (chartInstances.categoryChart) {
    chartInstances.categoryChart.destroy();
  }

  const colors = [
    "#16805c",
    "#e74c3c",
    "#3498db",
    "#f39c12",
    "#9b59b6",
    "#1abc9c",
    "#34495e",
    "#e67e22"
  ];

  const ctx = canvas.getContext("2d");
  chartInstances.categoryChart = new Chart(ctx, {
    type: "pie",
    data: {
      labels: categories.map((c) => c.name),
      datasets: [
        {
          data: categories.map((c) => c.qty),
          backgroundColor: colors.slice(0, categories.length),
          borderColor: "#fff",
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: getChartTextColor(),
            padding: 15,
            font: { size: 12 }
          }
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              const label = context.label || "";
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const value = context.parsed || 0;
              const percentage = ((value / total) * 100).toFixed(1);
              return label + ": " + value + " pcs (" + percentage + "%)";
            }
          },
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          titleColor: "#fff",
          bodyColor: "#fff",
          borderColor: "#16805c",
          borderWidth: 1
        }
      }
    }
  });
}

// Helper function to get chart text color based on dark mode
function getChartTextColor() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark" || 
                 window.matchMedia("(prefers-color-scheme: dark)").matches;
  return isDark ? "#e0e0e0" : "#333333";
}

// Helper function to get chart grid color based on dark mode
function getChartGridColor() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark" || 
                 window.matchMedia("(prefers-color-scheme: dark)").matches;
  return isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)";
}

export function profitOf(trx) {
  const cost = (trx.items || []).reduce((total, item) => total + (Number(item.cost) || 0) * item.qty, 0);
  return (Number(trx.total) || 0) - cost;
}

function makeSummary(rows) {
  return rows.reduce((summary, trx) => {
    summary.count += 1;
    summary.sales += Number(trx.total) || 0;
    summary.profit += profitOf(trx);
    if (trx.paymentMethod === "Tunai") summary.cash += Number(trx.total) || 0;
    if (trx.paymentMethod === "QRIS") summary.qris += Number(trx.total) || 0;
    return summary;
  }, { count: 0, sales: 0, profit: 0, cash: 0, qris: 0 });
}

function card(label, value, hint) {
  const icon = String(label || "").trim().split(" ")[0].slice(0,2).toUpperCase();
  return `
    <article class="stat-card">
      <div class="stat-icon">${icon}</div>
      <div class="stat-body"><small>${label}</small><strong>${value}</strong><span>${hint || ""}</span></div>
    </article>
  `;
}

function expensesToday() {
  const today = todayKey();
  return store.data.expenses
    .filter((row) => todayKey(new Date(row.createdAt)) === today)
    .reduce((total, row) => total + (Number(row.amount) || 0), 0);
}

function closeCash(render) {
  const today = todayKey();
  const rows = getReportTransactions(today);
  const summary = makeSummary(rows);
  const cashCounted = Number(prompt("Masukkan jumlah uang tunai fisik di laci kas", summary.cash));
  if (!Number.isFinite(cashCounted) || cashCounted < 0) return;
  const note = prompt("Catatan tutup kas hari ini", "") || "";
  const existing = store.data.cashClosings.find((row) => row.dateKey === today);
  const closing = {
    id: existing?.id || uid("cash"),
    dateKey: today,
    createdAt: new Date().toISOString(),
    cashier: store.currentUser?.name || "Owner",
    cashExpected: summary.cash,
    cashCounted,
    qris: summary.qris,
    sales: summary.sales,
    profit: summary.profit,
    expenses: expensesToday(),
    difference: cashCounted - summary.cash,
    note
  };
  if (existing) Object.assign(existing, closing);
  else store.data.cashClosings.unshift(closing);
  saveData();
  addActivity("Tutup kas harian");
  alert(`Tutup kas disimpan. Selisih: ${money(closing.difference)}`);
  render("reports");
}

function exportExcel() {
  const XLSX = window.XLSX;
  if (!XLSX) {
    alert("Library Excel belum siap. Silakan refresh halaman dan coba lagi.");
    return;
  }

  const today = todayKey();
  const todayTrx = getReportTransactions(today);
  const allExpenses = store.data.expenses.filter((row) => todayKey(new Date(row.createdAt)) === today);
  const dailySummary = makeSummary(todayTrx);
  const totalExpenses = allExpenses.reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);

  const headerRow = 11;
  const rows = [
    ["LAPORAN KAS HARIAN"],
    [],
    ["Nama Toko", store.data.settings?.storeName || "Fissi Fashion"],
    ["Tanggal", new Date(today)],
    ["Kasir", store.currentUser?.name || "Owner"],
    ["Waktu Export", new Date()],
    ["Total Transaksi", dailySummary.count],
    ["Total Penjualan", dailySummary.sales],
    ["Total Pengeluaran", totalExpenses],
    ["Saldo Akhir", dailySummary.profit - totalExpenses],
    [],
    ["No", "Tanggal", "Jam", "No Transaksi", "Kasir", "Pelanggan", "Metode Pembayaran", "Subtotal", "Diskon", "Total"]
  ];

  todayTrx.forEach((trx, index) => {
    const trxDate = new Date(trx.createdAt || trx.date || Date.now());
    rows.push([
      index + 1,
      trxDate,
      trxDate,
      trx.number || trx.queueNo || "-",
      trx.cashier || "-",
      trx.customer || "-",
      trx.paymentMethod || "-",
      Number(trx.subtotal) || Number(trx.total) || 0,
      Number(trx.discount) || 0,
      Number(trx.total) || 0
    ]);
  });

  if (!todayTrx.length) {
    rows.push(["Tidak ada data transaksi."]);
  }

  rows.push([]);
  rows.push(["Total Transaksi", dailySummary.count]);
  rows.push(["Total Penjualan", dailySummary.sales]);
  rows.push(["Total Pengeluaran", totalExpenses]);
  rows.push(["Saldo Akhir", dailySummary.profit - totalExpenses]);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Kas Harian");

  ws['!cols'] = [
    { wpx: 35 }, { wpx: 90 }, { wpx: 60 }, { wpx: 110 }, { wpx: 100 }, { wpx: 140 }, { wpx: 140 }, { wpx: 110 }, { wpx: 90 }, { wpx: 110 }
  ];
  ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }];

  const titleStyle = {
    font: { bold: true, size: 16, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "1F4788" } },
    alignment: { horizontal: "center", vertical: "center" }
  };
  ws['A1'].s = titleStyle;

  const headerStyle = {
    font: { bold: true, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "1F4788" } },
    border: getAllBorders(),
    alignment: { horizontal: "center", vertical: "center" }
  };
  const rowStyle = {
    font: { size: 10 },
    border: getAllBorders(),
    alignment: { vertical: "center" }
  };

  const summaryStartRow = rows.length - 4;
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    for (let colIndex = 0; colIndex < 10; colIndex += 1) {
      const cellRef = XLSX.utils.encode_cell({ r: rowIndex, c: colIndex });
      if (!ws[cellRef]) continue;
      if (rowIndex === headerRow) {
        ws[cellRef].s = headerStyle;
      } else if (rowIndex > headerRow && rowIndex < summaryStartRow) {
        ws[cellRef].s = {
          ...rowStyle,
          alignment: {
            ...rowStyle.alignment,
            horizontal: colIndex === 0 || colIndex === 7 || colIndex === 8 || colIndex === 9 ? "right" : "left"
          }
        };
        if (colIndex === 1 || colIndex === 2) {
          ws[cellRef].z = "dd/mm/yyyy";
        }
        if (colIndex === 7 || colIndex === 8 || colIndex === 9) {
          ws[cellRef].z = '"Rp "#,##0';
        }
      }
    }
  }

  const fileName = `Kas_Harian_${today}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

// Helper function to create borders for all sides
function getAllBorders() {
  const border = {
    top: { style: "thin", color: { rgb: "CCCCCC" } },
    bottom: { style: "thin", color: { rgb: "CCCCCC" } },
    left: { style: "thin", color: { rgb: "CCCCCC" } },
    right: { style: "thin", color: { rgb: "CCCCCC" } }
  };
  return border;
}

// Helper function to format export time
function formatExportTime(date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

function getReportTransactions(today) {
  return store.data.transactions.filter((trx) => {
    const trxDateKey = trx.dateKey || todayKey(new Date(trx.createdAt || trx.created_at || trx.date || Date.now()));
    return trxDateKey === today && trx.orderStatus !== "Dibatalkan";
  });
}
