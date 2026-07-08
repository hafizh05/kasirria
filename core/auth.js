import { store, addActivity } from "./store.js";

export const roles = {
  Owner: [
    "dashboard",
    "cashier",
    "orders",
    "products",
    "analytics",
    "stock",
    "reports",
    "finance",
    "users",
    "settings",
    "help",
  ],
  Admin: [
    "dashboard",
    "cashier",
    "orders",
    "products",
    "analytics",
    "stock",
    "reports",
    "finance",
    "users",
    "help",
  ],
  Kasir: [
    "dashboard",
    "cashier",
    "orders",
    "analytics",
    "reports",
    "help",
  ],
  Karyawan: ["dashboard", "cashier", "orders", "help"],
};

const SESSION_KEY = "kasirria-current-user";

function normalizeRole(role) {
  const value = String(role || "Kasir").trim();
  const normalized = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  return ["Owner", "Admin", "Kasir", "Karyawan"].includes(normalized) ? normalized : "Kasir";
}

export function restoreSession() {
  if (!store.data.settings.loginRequired || store.data.settings.simpleOwnerMode) {
    store.currentUser = { id: "owner", name: "Owner", role: "Owner" };
    return;
  }

  const saved = sessionStorage.getItem(SESSION_KEY);
  if (!saved) {
    store.currentUser = null;
    return;
  }

  try {
    const restored = JSON.parse(saved);
    restored.role = normalizeRole(restored.role);
    store.currentUser = restored;
  } catch {
    store.currentUser = null;
  }
}

export function login(username, password) {
  const user = store.data.users.find(
    (row) => row.active !== false && row.username === String(username).trim()
  );

  if (!user || user.password !== String(password)) return false;

  store.currentUser = { id: user.id, name: user.name, role: normalizeRole(user.role), photo: user.photo };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(store.currentUser));
  addActivity(`Login sebagai ${user.name}`);
  return true;
}

export function logout() {
  addActivity(`Logout ${store.currentUser?.name || "pengguna"}`);
  store.currentUser = null;
  sessionStorage.removeItem(SESSION_KEY);
}

export function canAccess(page) {
  if (!store.data.settings.loginRequired || store.data.settings.simpleOwnerMode) return true;
  const role = normalizeRole(store.currentUser?.role);
  return roles[role]?.includes(page);
}

export function firstPageForRole() {
  if (store.currentUser?.role === "Kasir") return "cashier";
  return "dashboard";
}
