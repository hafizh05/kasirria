import { store, saveData, exportData, importData } from "./core/store.js";
import { restoreSession, canAccess, firstPageForRole, logout } from "./core/auth.js";
import { shell, bindLayout, setActive, pages } from "./ui/layout.js";
import { dashboardView } from "./features/dashboard.js";
import { cashierView, bindCashier, ordersView, bindOrders } from "./features/cashier.js";
import { productsView, bindProducts } from "./features/products.js";
import { analyticsView, bindAnalytics } from "./features/analytics.js";
import { stockView, bindStock } from "./features/stock.js";
import { reportsView, bindReports } from "./features/reports.js?v=20260708-01";
import { financeView, bindFinance } from "./features/finance.js";
import { usersView, bindUsers } from "./features/users.js";
import { settingsView, bindSettings } from "./features/settings.js";
import { helpView, bindHelp } from "./features/help.js";
import { renderLogin as renderLoginPage, renderRegister as renderRegisterPage } from "./features/auth.js";

const app = document.getElementById("app");
let deferredInstallPrompt = null;
let isInstalled = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  updateInstallButtons();
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  isInstalled = true;
  updateInstallButtons();
});

const pageHelp = {
  dashboard: "Ringkasan usaha dan tombol cepat untuk kerja harian.",
  cashier: "Pilih produk, tampilkan QRIS jika perlu, lalu simpan transaksi.",
  orders: "Pantau pesanan dan cetak struk jika dibutuhkan.",
  products: "Tambah produk, harga jual, HPP/modal, dan stok awal.",
  analytics: "Lihat performa bisnis, grafik penjualan, dan produk terlaris.",
  stock: "Catat stok masuk, stok keluar, atau barang rusak.",
  reports: "Lihat penjualan, laba, kasir, dan riwayat transaksi.",
  finance: "Hitung HPP, biaya usaha, dan laba bersih.",
  users: "Atur Owner, Admin, Kasir, serta akun username/password.",
  settings: "Atur identitas toko, QRIS, dan kebijakan login.",
  help: "Lihat panduan singkat penggunaan aplikasi."
};

const views = {
  dashboard: [dashboardView],
  cashier: [cashierView, bindCashier],
  orders: [ordersView, bindOrders],
  products: [productsView, bindProducts],
  analytics: [analyticsView, bindAnalytics],
  stock: [stockView, bindStock],
  reports: [reportsView, bindReports],
  finance: [financeView, bindFinance],
  users: [usersView, bindUsers],
  settings: [settingsView, bindSettings],
  help: [helpView, bindHelp]
};

restoreSession();
renderApp();

function renderApp(preferredPage = store.page, keepShell = false) {
  // If not logged in, show Login page
  if (!store.currentUser && store.data.settings.loginRequired && !store.data.settings.simpleOwnerMode) {
    renderLogin();
    return;
  }

  // Render app shell and navigate to page
  if (!keepShell || !document.getElementById("content")) {
    app.className = "app-shell";
    app.innerHTML = shell();
    bindLayout(navigate, handleLogout);
    bindBackupRestore();
    bindInstallButtons();
  }

  navigate(canAccess(preferredPage) ? preferredPage : firstPageForRole());
}

function handleLogout() {
  logout();
  store.data.settings.loginRequired = true;
  store.data.settings.simpleOwnerMode = false;
  saveData();
  renderLogin();
}

function renderLogin() {
  renderLoginPage(app, {
    onLoginSuccess: () => renderApp(firstPageForRole()),
    onGoRegister: renderRegister,
    afterRender: bindInstallButtons
  });
}

function renderRegister() {
  renderRegisterPage(app, {
    onRegisterSuccess: renderLogin,
    onGoLogin: renderLogin,
    afterRender: bindInstallButtons
  });
}

function navigate(page) {
  const target = canAccess(page) ? page : firstPageForRole();
  store.page = target;
  const content = document.getElementById("content");
  const pageTitle = document.getElementById("pageTitle");
  const help = document.getElementById("pageHelp");
  const label = pages.find(([id]) => id === target)?.[1] || "Beranda";
  const [view, bind] = views[target] || views.dashboard;

  pageTitle.textContent = label;
  help.textContent = pageHelp[target] || "";
  setActive(target);
  content.innerHTML = view();
  bind?.(target === "settings" ? renderApp : navigate);
  bindQuickLinks();
}

function bindQuickLinks() {
  document.querySelectorAll("#content [data-page]").forEach((button) => {
    button.addEventListener("click", () => navigate(button.dataset.page));
  });
}

function bindBackupRestore() {
  document.getElementById("backupButton")?.addEventListener("click", exportData);
  document.getElementById("restoreInput")?.addEventListener("change", (event) => {
    const file = event.currentTarget.files[0];
    if (!file) return;
    if (!confirm("Restore akan mengganti data di aplikasi ini. Lanjutkan?")) return;
    importData(file, () => {
      alert("Data berhasil direstore.");
      renderApp(firstPageForRole());
    });
  });
}

function bindInstallButtons() {
  document.querySelectorAll(".install-button").forEach((button) => {
    button.hidden = Boolean(isInstalled);
    button.onclick = requestInstall;
  });
  updateInstallButtons();
}

function updateInstallButtons() {
  document.querySelectorAll(".install-button").forEach((button) => {
    button.hidden = true;
    button.textContent = "";
  });
}

async function requestInstall() {
  if (isInstalled) return;
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  updateInstallButtons();
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      return Promise.all(registrations.map((registration) => registration.unregister()));
    }).catch(() => {}).finally(() => {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {});
    });
  });
}
