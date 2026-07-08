import { store, saveData, addActivity } from "../core/store.js";
import { escapeHtml, formatDate, money, todayKey, uid } from "../core/helpers.js";
import { productVisual } from "../ui/productVisual.js";

export function cashierView() {
  const categories = ["Semua", ...new Set(store.data.products.filter((p) => p.active).map((p) => p.category))];
  const qris = store.data.settings.qris;

  return `
    <div class="cashier-layout">
      <section class="panel">
        <div class="panel-head"><h2>Pilih Produk</h2><select id="categoryFilter">${categories.map((c) => `<option>${escapeHtml(c)}</option>`).join("")}</select></div>
        <p class="feature-help">Cari atau pilih produk, lalu tekan Tambah.</p>
        <input id="productSearch" type="search" placeholder="Cari produk...">
        <div id="productGrid" class="catalog"></div>
      </section>
      <section class="panel cart-panel">
        <div class="panel-head"><h2>Transaksi Baru</h2><button id="clearCart" class="danger">Kosongkan</button></div>
        <label>Nama pelanggan / pemesan<input id="customerName" placeholder="Contoh: Rina"></label>
        <label>Nomor meja / catatan singkat<input id="orderNote" placeholder="Contoh: meja 2, less sugar"></label>
        <div id="cartList" class="cart-list"></div>
        <label>Diskon (%)<input id="discountInput" type="number" min="0" max="100" value="0"></label>
        <label>Metode pembayaran<select id="paymentMethod"><option>Tunai</option><option>QRIS</option></select></label>
        <div id="qrisBox" class="qris-box ${qris.image ? "" : "is-warning"}">
          ${qris.image ? `<strong>Scan QRIS Toko</strong><img src="${qris.image}" alt="QRIS"><small>${escapeHtml(qris.name || qris.owner || "QRIS")}</small>` : `<strong>QRIS belum dipasang</strong><small>Owner/Admin perlu upload QRIS di Pengaturan.</small>`}
        </div>
        <label>Uang diterima<input id="paidInput" type="text" inputmode="numeric" pattern="[0-9]*" value="0"></label>
        <div id="cartSummary" class="cart-summary"></div>
        <button id="checkoutButton" class="primary pay-button">Simpan Transaksi</button>
      </section>
    </div>
  `;
}

export function bindCashier(render) {
  const refresh = () => refreshCashier(render);
  const productSearch = document.getElementById("productSearch");
  const categoryFilter = document.getElementById("categoryFilter");
  const discountInput = document.getElementById("discountInput");
  const paymentMethod = document.getElementById("paymentMethod");
  const paidInput = document.getElementById("paidInput");
  const clearCart = document.getElementById("clearCart");
  const checkoutButton = document.getElementById("checkoutButton");
  const productGrid = document.getElementById("productGrid");
  const cartList = document.getElementById("cartList");

  productSearch?.addEventListener("input", refresh);
  categoryFilter?.addEventListener("change", refresh);
  discountInput?.addEventListener("input", refresh);
  paymentMethod?.addEventListener("change", refresh);
  paidInput?.addEventListener("input", (event) => {
    const value = String(event.target.value || "").replace(/[^\d]/g, "");
    const numericValue = value ? Number(value) : 0;
    event.target.value = formatNumberInput(numericValue);
    refresh();
  });
  clearCart?.addEventListener("click", () => { store.cart = []; refresh(); });
  checkoutButton?.addEventListener("click", () => checkout(render));

  productGrid.onclick = (event) => {
    const button = event.target.closest("[data-add]");
    if (button) addToCart(button.dataset.add, render);
  };

  cartList.onclick = (event) => {
    const inc = event.target.closest("[data-inc]");
    if (inc) return changeQty(inc.dataset.inc, 1, render);
    const dec = event.target.closest("[data-dec]");
    if (dec) return changeQty(dec.dataset.dec, -1, render);
    const del = event.target.closest("[data-del]");
    if (del) {
      store.cart = store.cart.filter((item) => item.productId !== del.dataset.del);
      refreshCashier(render);
    }
  };

  refresh();
}

function refreshCashier(render) {
  const query = document.getElementById("productSearch").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const products = store.data.products.filter((product) => {
    if (!product.active) return false;
    if (category !== "Semua" && product.category !== category) return false;
    return !query || product.name.toLowerCase().includes(query);
  }).sort((a, b) => Number(b.favorite) - Number(a.favorite) || (b.sold || 0) - (a.sold || 0) || a.name.localeCompare(b.name));

  document.getElementById("productGrid").innerHTML = products.map((product) => `
    <article class="product-card">
      ${productVisual(product)}
      <div class="product-title"><strong>${escapeHtml(product.name)}</strong>${product.favorite ? `<span class="badge">Favorit</span>` : ""}</div>
      <small>${product.sku ? `${escapeHtml(product.sku)} • ` : ""}${escapeHtml(product.category)} | Stok ${product.stock} ${escapeHtml(product.unit || "pcs")} ${product.stock <= (product.minStock || 5) ? "| Hampir habis" : ""}</small>
      <div class="product-card-bottom">
        <b>${money(product.price)}</b>
        <button class="primary" data-add="${product.id}" ${product.stock <= 0 ? "disabled" : ""}>Tambah</button>
      </div>
    </article>
  `).join("");

  document.getElementById("cartList").innerHTML = store.cart.length
    ? store.cart.map((item) => `
      <div class="cart-item">
        <div class="item-main">
          ${productVisual(item, "thumb")}
          <div><strong>${escapeHtml(item.name)}</strong><small>${money(item.price)} x ${item.qty}</small></div>
        </div>
        <div class="qty">
          <button data-dec="${item.productId}">-</button><span>${item.qty}</span><button data-inc="${item.productId}">+</button><button class="danger" data-del="${item.productId}">x</button>
        </div>
      </div>
    `).join("")
    : `<div class="empty">Keranjang masih kosong.</div>`;

  const totals = totalsOfCart();
  const method = document.getElementById("paymentMethod").value;
  document.getElementById("qrisBox").hidden = method !== "QRIS";
  if (method === "QRIS") document.getElementById("paidInput").value = formatNumberInput(Math.round(totals.total));
  document.getElementById("cartSummary").innerHTML = `
    <div><span>Subtotal</span><strong>${money(totals.subtotal)}</strong></div>
    <div><span>Diskon</span><strong>${money(totals.discount)}</strong></div>
    <div><span>Total Bayar</span><strong>${money(totals.total)}</strong></div>
    <div><span>Kembalian</span><strong>${money(totals.change)}</strong></div>
  `;
}

function addToCart(productId, render) {
  const product = store.data.products.find((p) => p.id === productId);
  if (!product || product.stock <= 0) return;
  const item = store.cart.find((row) => row.productId === productId);
  if (item) {
    if (item.qty >= product.stock) return alert("Stok tidak cukup.");
    item.qty += 1;
  } else {
    store.cart.push({ productId, name: product.name, category: product.category, image: product.image || "", price: product.price, cost: product.cost, qty: 1 });
  }
  refreshCashier(render);
}

function changeQty(productId, delta, render) {
  const item = store.cart.find((row) => row.productId === productId);
  const product = store.data.products.find((p) => p.id === productId);
  if (!item || !product) return;
  if (delta > 0 && item.qty >= product.stock) return alert("Stok tidak cukup.");
  item.qty += delta;
  if (item.qty <= 0) store.cart = store.cart.filter((row) => row.productId !== productId);
  refreshCashier(render);
}

function totalsOfCart() {
  const subtotal = store.cart.reduce((total, item) => total + item.price * item.qty, 0);
  const discountRate = Number(document.getElementById("discountInput")?.value) || 0;
  const discount = subtotal * Math.min(discountRate, 100) / 100;
  const total = subtotal - discount;
  const paid = Number(String(document.getElementById("paidInput")?.value || "").replace(/[^\d]/g, "")) || 0;
  return { subtotal, discount, total, paid, change: Math.max(paid - total, 0) };
}

function formatNumberInput(value) {
  const number = Number(value) || 0;
  return new Intl.NumberFormat("id-ID").format(number);
}

function checkout(render) {
  if (!store.cart.length) return alert("Keranjang masih kosong.");
  const totals = totalsOfCart();
  const method = document.getElementById("paymentMethod").value;
  if (method === "Tunai" && totals.paid < totals.total) return alert("Uang diterima masih kurang.");
  if (method === "QRIS") {
    if (!store.data.settings.qris.image) return alert("QRIS belum dipasang di Pengaturan.");
    if (!confirm(`Pastikan pembayaran QRIS ${money(totals.total)} sudah masuk. Simpan transaksi?`)) return;
  }

  const dateKey = todayKey();
  const dailyCount = store.data.transactions.filter((row) => row.dateKey === dateKey).length + 1;
  const queueNo = String(dailyCount).padStart(3, "0");
  const trxNumber = `${dateKey.replaceAll("-", "")}-${queueNo}`;
  const transaction = {
    id: uid("trx"),
    number: trxNumber,
    queueNo,
    dateKey,
    createdAt: new Date().toISOString(),
    customer: document.getElementById("customerName").value.trim() || "Umum",
    note: document.getElementById("orderNote").value.trim(),
    cashier: store.currentUser?.name || "Owner",
    paymentMethod: method,
    paymentStatus: "Sudah Dibayar",
    orderStatus: "Baru",
    items: store.cart.map((item) => ({ ...item })),
    ...totals
  };

  transaction.items.forEach((item) => {
    const product = store.data.products.find((row) => row.id === item.productId);
    if (!product) return;
    product.stock -= item.qty;
    product.sold = (product.sold || 0) + item.qty;
  });

  store.data.transactions.unshift(transaction);
  store.cart = [];
  saveData();
  window.dispatchEvent(new CustomEvent("app:data-changed"));
  addActivity(`Transaksi ${transaction.number}`);
  alert(`Transaksi tersimpan. Nomor pesanan: ${queueNo}`);
  if (confirm("Cetak struk sekarang? Pilih OK untuk membuka struk.")) printReceipt(transaction.id);
  render("orders");
}

export function ordersView() {
  const rows = store.data.transactions.slice(0, 50);
  return `
    <section class="panel">
      <div class="panel-head"><h2>Pesanan dan Riwayat</h2></div>
      <p class="feature-help">Lihat pesanan berjalan, ubah status, dan cetak ulang struk.</p>
      <div class="list">
        ${rows.length ? rows.map((trx) => `
          <div class="list-item">
            <div><strong>#${trx.queueNo} - ${escapeHtml(trx.customer)}</strong><small>${formatDate(trx.createdAt)} | ${trx.paymentMethod} | ${trx.orderStatus} | ${money(trx.total)}</small></div>
            <div class="row-actions">
              ${["Baru", "Diproses", "Selesai", "Sudah diambil", "Dibatalkan"].map((status) => `<button data-status="${trx.id}|${status}">${status}</button>`).join("")}
              <button data-receipt="${trx.id}" class="secondary">Struk</button>
            </div>
          </div>
        `).join("") : `<div class="empty">Belum ada transaksi.</div>`}
      </div>
    </section>
  `;
}

export function bindOrders(render) {
  document.querySelectorAll("[data-status]").forEach((button) => {
    button.addEventListener("click", () => {
      const [id, status] = button.dataset.status.split("|");
      const trx = store.data.transactions.find((row) => row.id === id);
      if (!trx) return;
      trx.orderStatus = status;
      saveData();
      render("orders");
    });
  });
  document.querySelectorAll("[data-receipt]").forEach((button) => button.addEventListener("click", () => printReceipt(button.dataset.receipt)));
}

function printReceipt(id) {
  const trx = store.data.transactions.find((row) => row.id === id);
  if (!trx) return;
  const settings = store.data.settings;
  const width = settings.receiptWidth === "80" ? "80mm" : "58mm";
  const win = window.open("", "_blank");
  const items = trx.items.map((item) => `
    <div class="item">
      <div class="item-name">${escapeHtml(item.name)}</div>
      <div class="item-line"><span>${item.qty} x ${money(item.price)}</span><strong>${money(item.qty * item.price)}</strong></div>
    </div>
  `).join("");
  win.document.write(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Struk #${escapeHtml(trx.queueNo)}</title>
      <style>
        * { box-sizing: border-box; }
        body { margin: 0; background: linear-gradient(135deg, #eef7f3, #f7f4ea); color: #111; font-family: Arial, Helvetica, sans-serif; }
        .page { min-height: 100vh; display: grid; grid-template-columns: minmax(280px, 360px) 1fr; }
        .side { background: #10251f; color: #fff; padding: 28px; display: flex; flex-direction: column; gap: 18px; }
        .brand { display: flex; align-items: center; gap: 12px; }
        .mark { width: 48px; height: 48px; border-radius: 10px; background: #16805c; display: grid; place-items: center; font-size: 26px; font-weight: 900; }
        .side h1 { margin: 12px 0 4px; font-size: 28px; line-height: 1.15; }
        .side p { margin: 0; color: #d7e2df; line-height: 1.5; }
        .toolbar { display: grid; gap: 10px; margin-top: auto; }
        .toolbar button { min-height: 48px; border: 0; border-radius: 8px; font-weight: 800; font-size: 15px; cursor: pointer; }
        .toolbar .print { background: #20a878; color: #fff; }
        .toolbar .close { background: rgba(255,255,255,.12); color: #fff; }
        .hint { padding: 12px; border: 1px solid rgba(255,255,255,.18); border-radius: 8px; color: #d7e2df; font-size: 13px; line-height: 1.45; }
        .preview { display: grid; place-items: start center; padding: 30px; overflow: auto; }
        .receipt { width: ${width}; margin: 0 auto; padding: 12px; background: #fff; font-size: ${settings.receiptWidth === "80" ? "12px" : "11px"}; line-height: 1.35; box-shadow: 0 24px 70px rgba(16,37,31,.22); border: 1px solid #e7e7e7; }
        .center { text-align: center; }
        .receipt h2 { margin: 0 0 4px; font-size: 16px; }
        .muted { color: #555; }
        .line { border-top: 1px dashed #111; margin: 8px 0; }
        .row, .item-line { display: flex; justify-content: space-between; gap: 8px; }
        .item { margin: 7px 0; }
        .item-name { font-weight: 700; }
        .total { font-size: 14px; font-weight: 800; }
        .thanks { margin-top: 2px; font-weight: 700; }
        @media (max-width: 760px) {
          .page { grid-template-columns: 1fr; }
          .side { min-height: auto; }
          .preview { padding: 18px; }
        }
        @media print {
          body { background: #fff; }
          .side { display: none; }
          .page { display: block; min-height: auto; }
          .preview { display: block; padding: 0; }
          .receipt { margin: 0; width: ${width}; box-shadow: none; }
          @page { margin: 0; size: ${width} auto; }
        }
      </style>
    </head>
    <body>
      <main class="page">
        <aside class="side">
          <div class="brand"><div class="mark">F</div><strong>${escapeHtml(settings.storeName)}</strong></div>
          <div>
            <h1>Preview Struk</h1>
            <p>Periksa transaksi, lalu cetak ke printer biasa atau printer Bluetooth yang sudah dipairing.</p>
          </div>
          <div class="hint">Untuk printer Bluetooth: pairing printer dulu di Android/Windows, tekan Cetak / Bluetooth, lalu pilih printer tersebut dari menu print.</div>
          <div class="toolbar">
            <button class="print" onclick="window.print()">Cetak / Bluetooth</button>
            <button class="close" onclick="window.close()">Tutup</button>
          </div>
        </aside>
        <section class="preview">
      <article class="receipt">
        <div class="center">
          <h2>${escapeHtml(settings.storeName)}</h2>
          ${settings.address ? `<div class="muted">${escapeHtml(settings.address)}</div>` : ""}
          ${settings.phone ? `<div class="muted">${escapeHtml(settings.phone)}</div>` : ""}
        </div>
        <div class="line"></div>
        <div class="row"><span>No</span><strong>${escapeHtml(trx.number || trx.queueNo)}</strong></div>
        <div class="row"><span>Tanggal</span><span>${formatDate(trx.createdAt)}</span></div>
        <div class="row"><span>Kasir</span><span>${escapeHtml(trx.cashier || "-")}</span></div>
        <div class="row"><span>Pelanggan</span><span>${escapeHtml(trx.customer)}</span></div>
        <div class="line"></div>
        ${items}
        <div class="line"></div>
        <div class="row"><span>Subtotal</span><span>${money(trx.subtotal)}</span></div>
        <div class="row"><span>Diskon</span><span>${money(trx.discount || 0)}</span></div>
        <div class="row total"><span>Total</span><span>${money(trx.total)}</span></div>
        <div class="row"><span>Metode</span><span>${escapeHtml(trx.paymentMethod)}</span></div>
        ${trx.paymentMethod === "Tunai" ? `<div class="row"><span>Diterima</span><span>${money(trx.paid)}</span></div><div class="row"><span>Kembali</span><span>${money(trx.change)}</span></div>` : ""}
        ${trx.note ? `<div class="line"></div><div>Catatan: ${escapeHtml(trx.note)}</div>` : ""}
        <div class="line"></div>
        <div class="center thanks">Terima kasih<br>Semoga usahanya lancar</div>
      </article>
        </section>
      </main>
    </body>
    </html>
  `);
  win.document.close();
}
