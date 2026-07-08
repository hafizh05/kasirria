import { store, saveData, addActivity } from "../core/store.js";
import { escapeHtml, money, uid } from "../core/helpers.js";
import { productVisual } from "../ui/productVisual.js";

export function productsView() {
  return `
    <div class="grid-two">
      <section class="panel">
        <div class="panel-head"><h2 id="productFormTitle">Tambah Produk</h2></div>
        <p class="feature-help">Isi atau ubah nama, harga jual, HPP/modal, stok, dan kategori produk.</p>
        <form id="productForm" class="form-grid">
          <input type="hidden" name="id" value="">
          <label>Nama produk<input name="name" required placeholder="Contoh: Ayam Geprek"></label>
          <label>Kode produk<input name="sku" placeholder="Contoh: KB-01"></label>
          <label>Kategori<input name="category" required placeholder="Contoh: Makanan"></label>
          <label>Harga jual<input name="price" type="number" min="0" required value="0"></label>
          <label>HPP / modal<input name="cost" type="number" min="0" required value="0"></label>
          <label>Stok<input name="stock" type="number" min="0" required value="0"></label>
          <label>Stok minimum<input name="minStock" type="number" min="0" required value="5"></label>
          <label>Satuan<input name="unit" placeholder="pcs / porsi / kg" value="pcs"></label>
          <label>Foto produk<input id="productImageInput" name="image" type="file" accept="image/*"></label>
          <div id="productImagePreview" class="image-preview">Belum ada foto. Aplikasi akan menampilkan ikon kategori.</div>
          <label class="check-row"><input name="removeImage" type="checkbox"> Hapus foto produk</label>
          <label class="check-row"><input name="favorite" type="checkbox"> Jadikan produk favorit</label>
          <div class="form-actions">
            <button id="saveProductButton" class="primary" type="submit">Simpan Produk</button>
            <button id="cancelEditButton" type="button" hidden>Batal Edit</button>
          </div>
        </form>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>Daftar Produk</h2><input id="productFilter" type="search" placeholder="Cari produk..."></div>
        <div id="productList" class="catalog"></div>
      </section>
    </div>
  `;
}

export function bindProducts(render) {
  const refresh = () => renderProductList(render);
  document.getElementById("productFilter").addEventListener("input", refresh);
  document.getElementById("cancelEditButton").addEventListener("click", resetProductForm);
  document.getElementById("productImageInput").addEventListener("change", previewSelectedImage);
  document.getElementById("productForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const id = String(form.get("id") || "");
    const product = id ? store.data.products.find((row) => row.id === id) : null;
    const imageFile = form.get("image");
    const values = {
      name: String(form.get("name")).trim(),
      sku: String(form.get("sku")).trim(),
      category: String(form.get("category")).trim() || "Umum",
      price: Number(form.get("price")) || 0,
      cost: Number(form.get("cost")) || 0,
      stock: Number(form.get("stock")) || 0,
      minStock: Number(form.get("minStock")) || 0,
      unit: String(form.get("unit")).trim() || "pcs",
      favorite: form.get("favorite") === "on",
      image: product?.image || ""
    };
    if (!values.name) return alert("Nama produk wajib diisi.");
    if (imageFile && imageFile.size) values.image = await readImageAsDataUrl(imageFile);
    if (form.get("removeImage") === "on") values.image = "";
    if (product) {
      Object.assign(product, values);
      addActivity(`Edit produk ${product.name}`);
    } else {
      store.data.products.unshift({ id: uid("prd"), ...values, active: true, sold: 0 });
      addActivity(`Tambah produk ${values.name}`);
    }
    saveData();
    resetProductForm();
    render("products");
  });
  refresh();
}

function renderProductList(render) {
  const query = document.getElementById("productFilter").value.toLowerCase();
  const products = store.data.products.filter((product) => !query || product.name.toLowerCase().includes(query));
  const container = document.getElementById("productList");
  container.innerHTML = products.length ? products.map((product) => {
    const margin = product.price - product.cost;
    return `
      <article class="product-card" data-id="${product.id}">
        ${productVisual(product)}
        <div class="product-title">
          <strong>${escapeHtml(product.name)}</strong>
          <small>${escapeHtml(product.category)}${product.sku ? ` • ${escapeHtml(product.sku)}` : ""}</small>
        </div>
        <div class="">
          <b>${money(product.price)}</b>
        </div>
        <div class="product-card-bottom">
          <div><small>Stok ${product.stock} ${escapeHtml(product.unit || "pcs")} • HPP ${money(product.cost)} • Laba ${money(margin)}</small></div>
          <div class="row-actions">
            <button data-edit-product="${product.id}">Edit</button>
            <button data-favorite-product="${product.id}" class="${product.favorite ? "primary" : "secondary"}">${product.favorite ? "Favorit" : "Jadikan Favorit"}</button>
            <button data-toggle-product="${product.id}" class="${product.active ? "secondary" : "primary"}">${product.active ? "Sembunyikan" : "Aktifkan"}</button>
          </div>
        </div>
      </article>
    `;
  }).join("") : `<div class="empty">Produk belum ada.</div>`;

  document.querySelectorAll("[data-toggle-product]").forEach((button) => {
    button.addEventListener("click", () => {
      const product = store.data.products.find((row) => row.id === button.dataset.toggleProduct);
      if (!product) return;
      product.active = !product.active;
      saveData();
      render("products");
    });
  });

  document.querySelectorAll("[data-favorite-product]").forEach((button) => {
    button.addEventListener("click", () => {
      const product = store.data.products.find((row) => row.id === button.dataset.favoriteProduct);
      if (!product) return;
      product.favorite = !product.favorite;
      saveData();
      addActivity(`${product.favorite ? "Favoritkan" : "Hapus favorit"} ${product.name}`);
      render("products");
    });
  });

  document.querySelectorAll("[data-edit-product]").forEach((button) => {
    button.addEventListener("click", () => fillProductForm(button.dataset.editProduct));
  });
}

function fillProductForm(productId) {
  const product = store.data.products.find((row) => row.id === productId);
  const form = document.getElementById("productForm");
  if (!product || !form) return;
  form.elements.id.value = product.id;
  form.elements.name.value = product.name;
  form.elements.sku.value = product.sku || "";
  form.elements.category.value = product.category;
  form.elements.price.value = product.price;
  form.elements.cost.value = product.cost;
  form.elements.stock.value = product.stock;
  form.elements.minStock.value = product.minStock || 0;
  form.elements.unit.value = product.unit || "pcs";
  form.elements.favorite.checked = Boolean(product.favorite);
  form.elements.removeImage.checked = false;
  setImagePreview(product.image, product.name);
  document.getElementById("productFormTitle").textContent = "Edit Produk";
  document.getElementById("saveProductButton").textContent = "Simpan Perubahan";
  document.getElementById("cancelEditButton").hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetProductForm() {
  const form = document.getElementById("productForm");
  if (!form) return;
  form.reset();
  form.elements.id.value = "";
  form.elements.price.value = 0;
  form.elements.cost.value = 0;
  form.elements.stock.value = 0;
  form.elements.minStock.value = 5;
  form.elements.unit.value = "pcs";
  form.elements.removeImage.checked = false;
  document.getElementById("productImageInput").value = "";
  setImagePreview("", "");
  document.getElementById("productFormTitle").textContent = "Tambah Produk";
  document.getElementById("saveProductButton").textContent = "Simpan Produk";
  document.getElementById("cancelEditButton").hidden = true;
}

function previewSelectedImage(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  readImageAsDataUrl(file).then((image) => setImagePreview(image, file.name));
}

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function setImagePreview(image, label) {
  const preview = document.getElementById("productImagePreview");
  if (!preview) return;
  preview.innerHTML = image
    ? `<img src="${image}" alt="${escapeHtml(label || "Foto produk")}"><small>Foto akan tampil di menu kasir.</small>`
    : "Belum ada foto. Aplikasi akan menampilkan ikon kategori.";
}
