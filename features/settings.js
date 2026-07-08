import { store, saveData, addActivity } from "../core/store.js";
import { escapeHtml } from "../core/helpers.js";

export function settingsView() {
  const settings = store.data.settings;
  const qris = settings.qris || {};
  return `
    <div class="grid-two">
      <section class="panel">
        <div class="panel-head"><h2>Identitas Usaha</h2></div>
        <p class="feature-help">Nama ini tampil di aplikasi dan struk.</p>
        <form id="storeForm" class="form-grid">
          <label>Nama usaha<input name="storeName" required value="${escapeHtml(settings.storeName)}"></label>
          <label>Alamat<input name="address" value="${escapeHtml(settings.address || "")}" placeholder="Opsional"></label>
          <label>No. HP<input name="phone" value="${escapeHtml(settings.phone || "")}" placeholder="Opsional"></label>
          <label>Ukuran struk<select name="receiptWidth"><option value="58" ${settings.receiptWidth !== "80" ? "selected" : ""}>58mm - printer thermal kecil</option><option value="80" ${settings.receiptWidth === "80" ? "selected" : ""}>80mm - printer thermal besar</option></select></label>
          <button class="primary full" type="submit">Simpan Identitas</button>
        </form>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>QRIS Toko</h2></div>
        <p class="feature-help">Upload foto QRIS milik usaha. Saat kasir memilih QRIS, gambar ini langsung muncul sebelum transaksi disimpan.</p>
        <form id="qrisForm" class="form-grid">
          <label>Nama QRIS<input name="name" value="${escapeHtml(qris.name || "")}" placeholder="Contoh: QRIS Toko Madura"></label>
          <label>Atas nama<input name="owner" value="${escapeHtml(qris.owner || "")}" placeholder="Contoh: Andika"></label>
          <label>ID / catatan QRIS<input name="id" value="${escapeHtml(qris.id || "")}" placeholder="Opsional"></label>
          <label>Foto QRIS<input id="qrisImage" type="file" accept="image/*"></label>
          <div class="qris-preview">${qris.image ? `<img src="${qris.image}" alt="QRIS tersimpan">` : "Belum ada foto QRIS."}</div>
          <button class="primary full" type="submit">Simpan QRIS</button>
        </form>
      </section>
    </div>
    <section class="panel">
      <div class="panel-head"><h2>Cara Login</h2></div>
      <p class="feature-help">Jika usaha dijalankan sendiri, aktifkan mode sendiri agar semua menu terbuka tanpa memilih karyawan.</p>
      <div class="setting-row">
        <div><strong>Wajib login saat aplikasi dibuka</strong><small>Disarankan jika ada karyawan.</small></div>
        <label class="switch"><input id="loginRequired" type="checkbox" ${settings.loginRequired ? "checked" : ""}><span></span></label>
      </div>
      <div class="setting-row">
        <div><strong>Mode usaha sendiri</strong><small>Untuk pemilik usaha tanpa karyawan. Semua fitur terbuka sebagai Owner.</small></div>
        <label class="switch"><input id="simpleOwnerMode" type="checkbox" ${settings.simpleOwnerMode ? "checked" : ""}><span></span></label>
      </div>
    </section>
  `;
}

export function bindSettings(renderApp) {
  document.getElementById("storeForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    store.data.settings.storeName = String(form.get("storeName")).trim() || "Fissi Fashion";
    store.data.settings.address = String(form.get("address")).trim();
    store.data.settings.phone = String(form.get("phone")).trim();
    store.data.settings.receiptWidth = String(form.get("receiptWidth")) || "58";
    saveData();
    addActivity("Ubah identitas usaha");
    renderApp("settings", true);
  });

  document.getElementById("qrisForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const saveQris = (image) => {
      store.data.settings.qris = {
        ...store.data.settings.qris,
        name: String(form.get("name")).trim(),
        owner: String(form.get("owner")).trim(),
        id: String(form.get("id")).trim(),
        image: image || store.data.settings.qris.image || ""
      };
      saveData();
      addActivity("Ubah QRIS toko");
      renderApp("settings", true);
    };
    const file = document.getElementById("qrisImage").files[0];
    if (!file) return saveQris();
    const reader = new FileReader();
    reader.onload = () => saveQris(reader.result);
    reader.readAsDataURL(file);
  });

  document.getElementById("loginRequired").addEventListener("change", (event) => {
    store.data.settings.loginRequired = event.currentTarget.checked;
    if (!store.data.settings.loginRequired) store.data.settings.simpleOwnerMode = true;
    saveData();
    renderApp("settings", true);
  });

  document.getElementById("simpleOwnerMode").addEventListener("change", (event) => {
    store.data.settings.simpleOwnerMode = event.currentTarget.checked;
    saveData();
    renderApp("settings", true);
  });
}
