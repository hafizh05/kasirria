import { escapeHtml } from "../core/helpers.js";

export function productVisual(product, className = "") {
  const extraClass = className ? ` ${escapeHtml(className)}` : "";
  if (product.image) {
    return `
      <div class="product-photo${extraClass}">
        <img src="${product.image}" alt="${escapeHtml(product.name)}">
      </div>
    `;
  }

  const category = String(product.category || "Produk");
  return `
    <div class="product-photo product-photo-fallback${extraClass}">
      <span>${categoryIcon(category)}</span>
      <small>${escapeHtml(category)}</small>
    </div>
  `;
}

export function categoryIcon(category) {
  const text = String(category || "").toLowerCase();
  if (text.includes("makan") || text.includes("nasi") || text.includes("roti")) return "MKN";
  if (text.includes("minum") || text.includes("kopi") || text.includes("teh")) return "MNM";
  if (text.includes("snack") || text.includes("cemilan")) return "SNK";
  if (text.includes("digital") || text.includes("pulsa")) return "DIG";
  if (text.includes("jasa") || text.includes("laundry")) return "JSA";
  return "PRD";
}
