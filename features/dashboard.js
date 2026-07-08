import { store } from "../core/store.js";
import { money, sum, todayKey } from "../core/helpers.js";

export function dashboardView() {
  const today = todayKey();
  const trxToday = store.data.transactions.filter((trx) => trx.dateKey === today && trx.orderStatus !== "Dibatalkan");
  const hppToday = trxToday.reduce((total, trx) => total + trx.items.reduce((sub, item) => sub + item.cost * item.qty, 0), 0);
  const salesToday = sum(trxToday, "total");
  const expenseToday = sum(store.data.expenses.filter((row) => todayKey(new Date(row.createdAt)) === today), "amount");
  const pendingOrders = store.data.transactions.filter((trx) => ["Baru", "Diproses"].includes(trx.orderStatus));
  const lowStock = store.data.products.filter((product) => product.active && product.stock <= (product.minStock || 5));
  const tips = businessTips(lowStock);
  return `
    <div class="top-actions quick-start">
      <button class="primary" data-page="cashier">Mulai Jualan</button>
      <button data-page="products">Tambah Produk</button>
      <button data-page="reports">Lihat Laporan</button>
    </div>
    <div class="stats">
      ${metric("Pendapatan Bersih", money(salesToday))}
      ${metric("Total Profit", money(salesToday - hppToday))}
      ${metric("Rata-Rata Order", money(trxToday.length ? Math.round(salesToday / trxToday.length) : 0))}
      ${metric("Transaksi Hari Ini", trxToday.length)}
    </div>
    <div class="grid-two">
      <section class="panel">
        <div class="panel-head"><h2>Produk Terlaris</h2></div>
        ${list(mostSold(6).map((p) => [p.name, `${p.sold} terjual • Stok ${p.stock}`]), "Belum ada data penjualan.")}
      </section>
      <section class="panel">
        <div class="panel-head"><h2>Perhatian Stok</h2></div>
        ${list(lowStock.slice(0, 8).map((item) => [item.name, `Sisa ${item.stock} ${item.unit} | Minimum ${item.minStock}`]), "Stok aman.")}
      </section>
    </div>
    <section class="panel">
      <div class="panel-head"><h2>Laporan Singkat</h2></div>
      <p class="feature-help">Ringkasan aktivitas dan laporan yang dapat dicetak.</p>
      ${salesTable(8)}
    </section>
  `;
}

function metric(label, value) {
  return `<article class="stat-card"><small>${label}</small><strong>${value}</strong></article>`;
}

function list(rows, empty) {
  if (!rows.length) return `<div class="empty">${empty}</div>`;
  return `<div class="list">${rows.map(([title, detail]) => `<div class="list-item"><div><strong>${title}</strong><small>${detail}</small></div></div>`).join("")}</div>`;
}

function mostSold(limit = 5) {
  return store.data.products.slice().sort((a,b) => (b.sold||0) - (a.sold||0)).slice(0, limit);
}

function salesTable(limit = 10) {
  const rows = store.data.transactions.slice().sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, limit);
  if (!rows.length) return `<div class="empty">Tidak ada transaksi.</div>`;
  return `
    <div class="table-wrap">
      <table>
        <thead><tr><th>NO</th><th>INVOICE</th><th>TANGGAL</th><th>PELANGGAN</th><th>KASIR</th><th>TOTAL</th></tr></thead>
        <tbody>
          ${rows.map((r, i) => `<tr><td>${i+1}</td><td>${r.invoice || r.id}</td><td>${new Date(r.createdAt || r.date || Date.now()).toLocaleString()}</td><td>${r.customer || '-'}</td><td>${r.cashier || r.createdBy || '-'}</td><td>${money(r.total)}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function businessTips(lowStock) {
  const tips = [];
  if (!store.data.settings.qris?.image) tips.push(["Pasang QRIS", "Upload foto QRIS di Pengaturan agar kasir tidak perlu mencari gambar pembayaran."]);
  if (store.data.products.some((product) => product.cost <= 0)) tips.push(["Lengkapi HPP", "Ada produk dengan HPP kosong. Isi HPP agar laporan laba tidak keliru."]);
  if (lowStock.length) tips.push(["Belanja stok", `${lowStock.length} produk sudah menipis. Cek menu Stok sebelum kehabisan saat jualan.`]);
  if (!store.data.expenses.length) tips.push(["Catat biaya usaha", "Mulai catat sewa, bensin, listrik, dan biaya lain agar laba bersih terlihat."]);
  if (!store.data.settings.phone && !store.data.settings.address) tips.push(["Lengkapi identitas struk", "Alamat atau nomor HP membuat struk terlihat lebih profesional."]);
  return tips;
}
