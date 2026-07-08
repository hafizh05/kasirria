import { store } from "../core/store.js";
import { canAccess } from "../core/auth.js";

export const pages = [
  ["dashboard", "Beranda", "BR"],
  ["cashier", "Jualan", "POS"],
  ["orders", "Pesanan", "PS"],
  ["products", "Produk", "PR"],
  ["analytics", "Analitik", "📊"],
  ["stock", "Stok", "ST"],
  ["reports", "Laporan", "LP"],
  ["finance", "Uang Usaha", "KU"],
  ["users", "Pengguna", "PG"],
  ["settings", "Pengaturan", "AT"],
  ["help", "Bantuan", "?"]
];

const forcedPages = new Set(["analytics"]);

export function shell() {
  const initials = String(store.currentUser?.name || "F").trim().charAt(0).toUpperCase();
  const photo = store.currentUser?.photo ? `<img src="${store.currentUser.photo}" alt="Avatar">` : `<span>${initials}</span>`;
  const navItems = [
    ...pages.filter(([id]) => canAccess(id) || forcedPages.has(id)).map(([id, label, icon]) => `<button data-page="${id}"><span class="nav-icon">${icon}</span><span>${label}</span></button>`),
    ...(!pages.some(([id]) => id === "analytics") ? ['<button data-page="analytics"><span class="nav-icon">📊</span><span>Analitik</span></button>'] : [])
  ];

  return `
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-mark">F</span>
        <div><strong>${store.data.settings.storeName}</strong><small>${store.currentUser?.role || "Belum login"}</small></div>
      </div>
      <nav class="nav">
        ${navItems.join("")}
      </nav>
      <button id="logoutButton" class="logout">Logout</button>
    </aside>
    <main class="main">
      <header class="topbar">
        <div class="topbar-title">
          <div>
            <h1 id="pageTitle">Beranda</h1>
            <p id="pageHelp">Aplikasi kasir modern Kasirria untuk kebutuhan toko dan usaha Anda.</p>
          </div>
        </div>
        <div class="topbar-meta">
          <div class="profile-card">
            <button id="profileButton" class="profile-toggle" type="button">
              <span class="profile-avatar">${photo}</span>
              <span class="profile-name">${store.currentUser?.name || "Owner"}</span>
            </button>
            <div id="profileDropdown" class="profile-dropdown hidden">
              <div class="profile-summary">
                <strong>${store.currentUser?.name || "Owner"}</strong>
                <small>${store.currentUser?.role || "Owner"}</small>
              </div>
              <button id="profileLogoutButton" class="danger full" type="button">Logout</button>
            </div>
          </div>
          <div class="top-actions">
            <button id="backupButton">Backup</button>
            <label class="file-button">Restore<input id="restoreInput" type="file" accept="application/json"></label>
          </div>
        </div>
      </header>
      <section id="content"></section>
    </main>
  `;
}

export function bindLayout(onNavigate, onLogout) {
  document.querySelectorAll("[data-page]").forEach((button) => {
    button.addEventListener("click", () => onNavigate(button.dataset.page));
  });
  document.getElementById("logoutButton")?.addEventListener("click", () => onLogout?.());
  document.getElementById("profileLogoutButton")?.addEventListener("click", () => onLogout?.());
  document.getElementById("profileButton")?.addEventListener("click", () => {
    document.getElementById("profileDropdown")?.classList.toggle("hidden");
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest?.(".profile-card")) {
      document.getElementById("profileDropdown")?.classList.add("hidden");
    }
  });
}

export function setActive(page) {
  document.querySelectorAll("[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });
}
