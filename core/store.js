import { clone, uid } from "./helpers.js";
import { defaultData } from "./defaultData.js";

const STORAGE_KEY = "usahaku-pos-v1";
const LEGACY_PRODUCT_NAMES = new Set([
  "Oversize T-Shirt",
  "Cargo Pants",
  "Slim Fit Jeans",
  "Hoodie Premium",
  "Flannel Shirt",
  "Basic Dress",
  "Long Skirt",
  "Sneakers Casual",
  "Sandal Fashion",
  "Baseball Cap"
]);

export const store = {
  data: loadData(),
  currentUser: null,
  cart: [],
  page: "dashboard"
};

function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) {
    return clone(defaultData);
  }

  try {
    const parsed = JSON.parse(saved);
    return normalize(parsed);
  } catch (err) {
    console.error("Data rusak, menggunakan data bawaan.", err);
    return clone(defaultData);
  }
}

function normalize(data) {
  const base = clone(defaultData);
  const savedProducts = Array.isArray(data.products) ? data.products : base.products;
  const hasLegacyProducts = savedProducts.some((product) => LEGACY_PRODUCT_NAMES.has(product.name));
  const products = hasLegacyProducts
    ? clone(base.products)
    : (savedProducts || base.products).map((product) => ({
        favorite: false,
        image: "",
        sold: 0,
        sku: "",
        barcode: "",
        active: true,
        ...product,
        stock: Number(product.stock) || 0,
        price: Number(product.price) || 0,
        cost: Number(product.cost) || 0
      }));

  const currentProductIds = new Set(products.map((product) => product.id));
  const transactions = (data.transactions || []).map((transaction) => ({
    ...transaction,
    items: (transaction.items || []).filter((item) => {
      const productId = item.productId;
      return !productId || currentProductIds.has(productId);
    })
  })).filter((transaction) => (transaction.items || []).length > 0);

  return {
    ...base,
    ...data,

    settings: {
      ...base.settings,
      ...(data.settings || {}),
      qris: {
        ...base.settings.qris,
        ...(data.settings?.qris || {})
      }
    },

    users: normalizeUsers(data.users || base.users),

    products,

    transactions,
    cashClosings: data.cashClosings || [],
    stockHistory: data.stockHistory || [],
    expenses: data.expenses || [],
    customers: data.customers || [],
    activities: data.activities || []
  };
}

function normalizeUsers(users) {
  return users.map(user => {
    const password = String(user.password || user.pin || "");
    return {
      id: user.id || uid("usr"),
      name: user.name || "",
      username:
        user.username ||
        user.name?.toLowerCase().replace(/\s+/g, "") ||
        "",
      password,
      role: normalizeRole(user.role),
      photo: user.photo || "",
      active: user.active !== false
    };
  });
}

function normalizeRole(role) {
  const value = String(role || "Kasir").trim();
  const normalized = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  return ["Owner", "Admin", "Kasir", "Karyawan"].includes(normalized) ? normalized : "Kasir";
}

export function saveData() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(store.data)
  );
}

export function resetData() {
  store.data = clone(defaultData);
  saveData();
}

export function addActivity(text) {
  store.data.activities.unshift({
    id: uid("act"),
    user: store.currentUser?.name || "System",
    text,
    createdAt: new Date().toISOString()
  });

  if (store.data.activities.length > 100) {
    store.data.activities.length = 100;
  }

  saveData();
}

export function exportData() {
  const blob = new Blob(
    [JSON.stringify(store.data, null, 2)],
    {
      type: "application/json"
    }
  );

  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");

  a.href = url;
  a.download = "backup-kasirria.json";

  a.click();

  URL.revokeObjectURL(url);
}

export function importData(file, callback) {
  const reader = new FileReader();

  reader.onload = () => {
    try {
      const json = JSON.parse(reader.result);

      store.data = normalize(json);

      saveData();

      callback?.();

      alert("Backup berhasil dipulihkan.");
    } catch {
      alert("File backup tidak valid.");
    }
  };

  reader.readAsText(file);
}
