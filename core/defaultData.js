import { uid } from "./helpers.js";

export function makeProduct(
  name,
  category,
  price,
  cost,
  stock,
  unit = "pcs",
  minStock = 5,
  favorite = false,
  image = "",
  sku = "",
  barcode = ""
) {
  return {
    id: uid("prd"),
    name,
    category,
    price,
    cost,
    stock,
    unit,
    minStock,
    favorite,
    image,
    active: true,
    sold: 0,
    sku,
    barcode
  };
}

export const defaultData = {
  settings: {
    storeName: "Fissi Fashion",
    address: "Indonesia",
    phone: "",
    logo: "",
    loginRequired: true,
    simpleOwnerMode: false,
    qris: {
      name: "",
      owner: "",
      id: "",
      image: ""
    },
    receiptWidth: "80"
  },

  users: [
    {
      id: "owner",
      name: "Owner",
      username: "owner",
      password: "owner123",
      role: "Owner",
      photo: "",
      active: true
    },
    {
      id: "admin",
      name: "Administrator",
      username: "admin",
      password: "admin123",
      role: "Admin",
      photo: "",
      active: true
    },
    {
      id: "kasir",
      name: "Kasir Utama",
      username: "kasir",
      password: "kasir123",
      role: "Kasir",
      photo: "",
      active: true
    }
  ],

  products: [
    makeProduct("Kemeja Batik", "Kemeja", 30000, 22000, 10, "pcs", 5, false, "", "KB-01", ""),
    makeProduct("Daster Kimono", "Daster", 35000, 26000, 6, "pcs", 3, false, "", "DK-01", ""),
    makeProduct("Daster Payung", "Daster", 30000, 22000, 8, "pcs", 3, false, "", "DP-01", ""),
    makeProduct("Daster Lowo", "Daster", 45000, 33000, 7, "pcs", 4, false, "", "DL-01", ""),
    makeProduct("Daster Lajuran", "Daster", 30000, 22000, 6, "pcs", 3, false, "", "DLA-01", ""),
    makeProduct("Sarung Batik", "Sarung", 65000, 48000, 10, "pcs", 5, false, "", "SB-01", ""),
    makeProduct("Rok Plisket Batik", "Rok", 40000, 29000, 4, "pcs", 2, false, "", "RP-01", "")
  ],

  transactions: [],
  cashClosings: [],
  stockHistory: [],
  expenses: [],
  customers: [],
  activities: []
};
