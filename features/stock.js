import { store, saveData, addActivity } from "../core/store.js";
import { escapeHtml, formatDate, uid } from "../core/helpers.js";

export function stockView() {
  return `
    <div class="grid-two">
      <section class="panel">
        <div class="panel-head"><h2>Tambah / Kurangi Stok</h2></div>
        <p class="feature-help">Pakai ini saat belanja barang, stok rusak, atau koreksi stok.</p>
        <form id="stockForm" class="form-grid">
          <label>Produk<select name="productId" required>${store.data.products.map((product) => `<option value="${product.id}">${escapeHtml(product.name)}${product.sku ? ` (${escapeHtml(product.sku)})` : ""} - stok ${product.stock}</option>`).join("")}</select></label>
          <label>Jenis<select name="type"><option value="in">Stok Masuk</option><option value="out">Stok Keluar/Rusak</option></select></label>
          <label>Jumlah<input name="qty" type="number" min="1" required value="1"></label>
          <label>Catatan<input name="note" placeholder="Contoh: beli grosir / rusak"></label>
          <button class="primary full" type="submit">Simpan Perubahan Stok</button>
        </form>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>Riwayat Stok</h2></div>
        <div class="list">
          ${store.data.stockHistory.slice(0, 50).map((row) => `
            <div class="list-item">
              <div><strong>${escapeHtml(row.productName)}</strong><small>${formatDate(row.createdAt)} | ${row.type === "in" ? "Masuk" : "Keluar"} ${row.qty} | ${escapeHtml(row.note || "-")}</small></div>
            </div>
          `).join("") || `<div class="empty">Belum ada riwayat stok.</div>`}
        </div>
      </section>
    </div>
  `;
}

export function bindStock(render) {
  document.getElementById("stockForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const product = store.data.products.find((row) => row.id === form.get("productId"));
    const qty = Number(form.get("qty")) || 0;
    const type = String(form.get("type"));
    if (!product || qty <= 0) return alert("Produk dan jumlah stok wajib benar.");
    if (type === "out" && product.stock < qty) return alert("Stok tidak cukup untuk dikurangi.");
    product.stock += type === "in" ? qty : -qty;
    store.data.stockHistory.unshift({
      id: uid("stk"),
      productId: product.id,
      productName: product.name,
      type,
      qty,
      note: String(form.get("note")).trim(),
      createdAt: new Date().toISOString()
    });
    saveData();
    addActivity(`${type === "in" ? "Stok masuk" : "Stok keluar"} ${product.name}`);
    render("stock");
  });
}
