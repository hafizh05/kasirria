import { store, saveData, addActivity } from "../core/store.js";
import { escapeHtml, formatDate, money, uid } from "../core/helpers.js";
import { profitOf } from "./reports.js";

export function financeView() {
  const sales = store.data.transactions.filter((trx) => trx.orderStatus !== "Dibatalkan");
  const grossProfit = sales.reduce((total, trx) => total + profitOf(trx), 0);
  const expenses = store.data.expenses.reduce((total, row) => total + row.amount, 0);
  const netProfit = grossProfit - expenses;

  return `
    <div class="stats">
      ${card("Laba Kotor", money(grossProfit), "Penjualan dikurangi HPP")}
      ${card("Biaya Usaha", money(expenses), "Sewa, bensin, listrik, dll")}
      ${card("Laba Bersih", money(netProfit), "Laba kotor dikurangi biaya")}
    </div>
    <div class="grid-two">
      <section class="panel">
        <div class="panel-head"><h2>Catat Biaya Usaha</h2></div>
        <p class="feature-help">Catat pengeluaran agar laba bersih lebih nyata.</p>
        <form id="expenseForm" class="form-grid">
          <label>Nama biaya<input name="name" required placeholder="Contoh: Sewa tempat"></label>
          <label>Jumlah<input name="amount" type="number" min="0" required value="0"></label>
          <label>Catatan<input name="note" placeholder="Opsional"></label>
          <button class="primary full" type="submit">Simpan Biaya</button>
        </form>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>Kalkulator HPP</h2></div>
        <p class="feature-help">Masukkan total modal bahan dan jumlah produk jadi. Hasil HPP bisa langsung dipasang ke produk.</p>
        <div class="form-grid">
          <label>Total modal bahan<input id="hppCost" type="number" min="0" value="0"></label>
          <label>Jumlah produk jadi<input id="hppQty" type="number" min="1" value="1"></label>
          <label>Harga jual per produk<input id="hppPrice" type="number" min="0" value="0"></label>
          <label>Terapkan HPP ke produk<select id="hppProduct"><option value="">Pilih produk jika ingin disimpan</option>${store.data.products.map((product) => `<option value="${product.id}">${escapeHtml(product.name)}</option>`).join("")}</select></label>
          <div class="result-box" id="hppResult">HPP/item: Rp 0</div>
          <button id="applyHppButton" class="secondary" type="button">Pakai HPP Ini ke Produk</button>
        </div>
      </section>
    </div>
    <section class="panel">
      <div class="panel-head"><h2>Riwayat Biaya</h2></div>
      <div class="list">
        ${store.data.expenses.slice(0, 50).map((row) => `
          <div class="list-item">
            <div><strong>${escapeHtml(row.name)}</strong><small>${formatDate(row.createdAt)} | ${escapeHtml(row.note || "-")}</small></div>
            <strong>${money(row.amount)}</strong>
          </div>
        `).join("") || `<div class="empty">Belum ada biaya usaha.</div>`}
      </div>
    </section>
  `;
}

export function bindFinance(render) {
  document.getElementById("expenseForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const expense = {
      id: uid("exp"),
      name: String(form.get("name")).trim(),
      amount: Number(form.get("amount")) || 0,
      note: String(form.get("note")).trim(),
      createdAt: new Date().toISOString()
    };
    if (!expense.name || expense.amount <= 0) return alert("Nama dan jumlah biaya wajib diisi.");
    store.data.expenses.unshift(expense);
    saveData();
    addActivity(`Catat biaya ${expense.name}`);
    render("finance");
  });

  ["hppCost", "hppQty", "hppPrice"].forEach((id) => document.getElementById(id).addEventListener("input", updateHpp));
  document.getElementById("hppProduct").addEventListener("change", fillHppFromProduct);
  document.getElementById("applyHppButton").addEventListener("click", () => applyHpp(render));
  updateHpp();
}

function updateHpp() {
  const cost = Number(document.getElementById("hppCost").value) || 0;
  const qty = Math.max(Number(document.getElementById("hppQty").value) || 1, 1);
  const price = Number(document.getElementById("hppPrice").value) || 0;
  const hpp = cost / qty;
  const profit = price - hpp;
  const margin = price > 0 ? Math.round((profit / price) * 100) : 0;
  document.getElementById("hppResult").textContent = `HPP/item: ${money(hpp)} | Laba/item: ${money(profit)} | Margin ${margin}%`;
  return hpp;
}

function fillHppFromProduct() {
  const product = store.data.products.find((row) => row.id === document.getElementById("hppProduct").value);
  if (!product) return;
  document.getElementById("hppCost").value = product.cost;
  document.getElementById("hppQty").value = 1;
  document.getElementById("hppPrice").value = product.price;
  updateHpp();
}

function applyHpp(render) {
  const product = store.data.products.find((row) => row.id === document.getElementById("hppProduct").value);
  if (!product) return alert("Pilih produk yang ingin diberi HPP.");
  const hpp = Math.round(updateHpp());
  product.cost = hpp;
  saveData();
  addActivity(`Terapkan HPP ${product.name}`);
  alert(`HPP ${product.name} disimpan: ${money(hpp)}`);
  render("finance");
}

function card(label, value, hint) {
  return `<article class="stat-card"><small>${label}</small><strong>${value}</strong><span>${hint}</span></article>`;
}
