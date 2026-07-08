import json
import os
import shutil
from datetime import datetime
import tkinter as tk
from tkinter import filedialog, messagebox, ttk

try:
    from PIL import Image, ImageTk
except ImportError:
    Image = None
    ImageTk = None


DATA_FILE = "kasir_data.json"
IMAGE_DIR = "product_images"

PAYMENT_METHODS = ("Tunai", "QRIS", "Debit", "Kredit", "Transfer", "E-Wallet")
CATEGORIES = ("Makanan", "Minuman", "Snack", "Jasa", "Digital", "Lainnya")

DEFAULT_PRODUCTS = [
    {"id": "p-1", "name": "Nasi Goreng", "category": "Makanan", "price": 18000, "stock": 20, "photo": ""},
    {"id": "p-2", "name": "Es Teh Manis", "category": "Minuman", "price": 5000, "stock": 35, "photo": ""},
    {"id": "p-3", "name": "Kopi Susu", "category": "Minuman", "price": 12000, "stock": 18, "photo": ""},
    {"id": "p-4", "name": "Roti Bakar", "category": "Snack", "price": 15000, "stock": 16, "photo": ""},
    {"id": "p-5", "name": "Pulsa 50K", "category": "Digital", "price": 52000, "stock": 10, "photo": ""},
    {"id": "p-6", "name": "Air Mineral", "category": "Minuman", "price": 4000, "stock": 40, "photo": ""},
]


def rupiah(value):
    return f"Rp{int(value):,}".replace(",", ".")


def today_label():
    return datetime.now().strftime("%d/%m/%Y")


class KasirApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Kasir Serbaguna")
        self.root.geometry("1240x760")
        self.root.minsize(1080, 660)

        self.products = []
        self.history = []
        self.cart = {}
        self.selected_photo_path = ""
        self.image_cache = {}
        self.syncing_payment = False

        self.search_var = tk.StringVar()
        self.category_filter_var = tk.StringVar(value="Semua")
        self.discount_var = tk.StringVar(value="0")
        self.tax_var = tk.StringVar(value="0")
        self.paid_var = tk.StringVar(value="0")
        self.payment_method_var = tk.StringVar(value="Tunai")

        self.name_var = tk.StringVar()
        self.price_var = tk.StringVar()
        self.stock_var = tk.StringVar()
        self.category_var = tk.StringVar(value=CATEGORIES[0])

        self.load_data()
        self.build_ui()
        self.show_page("home")
        self.refresh_all()
        self.tick_clock()

    def load_data(self):
        if not os.path.exists(DATA_FILE):
            self.products = [item.copy() for item in DEFAULT_PRODUCTS]
            self.history = []
            self.save_data()
            return

        with open(DATA_FILE, "r", encoding="utf-8") as file:
            data = json.load(file)

        self.products = data.get("products", [item.copy() for item in DEFAULT_PRODUCTS])
        self.history = data.get("history", [])
        for product in self.products:
            product.setdefault("category", "Lainnya")
            product.setdefault("photo", "")

    def save_data(self):
        data = {"products": self.products, "history": self.history}
        with open(DATA_FILE, "w", encoding="utf-8") as file:
            json.dump(data, file, indent=2, ensure_ascii=False)

    def build_ui(self):
        self.root.configure(bg="#eef3f7")
        self.configure_style()

        self.shell = ttk.Frame(self.root, style="App.TFrame")
        self.shell.pack(fill="both", expand=True)
        self.shell.columnconfigure(1, weight=1)
        self.shell.rowconfigure(0, weight=1)

        self.build_sidebar()
        self.build_pages()

    def configure_style(self):
        style = ttk.Style()
        style.theme_use("clam")
        style.configure("App.TFrame", background="#eef3f7")
        style.configure("Sidebar.TFrame", background="#162332")
        style.configure("Page.TFrame", background="#eef3f7")
        style.configure("Panel.TFrame", background="#ffffff", relief="flat")
        style.configure("Soft.TFrame", background="#f6f9fb")
        style.configure("Title.TLabel", background="#eef3f7", foreground="#172026", font=("Segoe UI", 24, "bold"))
        style.configure("Sub.TLabel", background="#eef3f7", foreground="#66727a", font=("Segoe UI", 10))
        style.configure("PageTitle.TLabel", background="#eef3f7", foreground="#172026", font=("Segoe UI", 20, "bold"))
        style.configure("PanelTitle.TLabel", background="#ffffff", foreground="#172026", font=("Segoe UI", 14, "bold"))
        style.configure("Text.TLabel", background="#ffffff", foreground="#172026", font=("Segoe UI", 10))
        style.configure("Muted.TLabel", background="#ffffff", foreground="#66727a", font=("Segoe UI", 9))
        style.configure("SoftMuted.TLabel", background="#f6f9fb", foreground="#66727a", font=("Segoe UI", 9))
        style.configure("Metric.TLabel", background="#ffffff", foreground="#0e6045", font=("Segoe UI", 18, "bold"))
        style.configure("SidebarTitle.TLabel", background="#162332", foreground="#ffffff", font=("Segoe UI", 16, "bold"))
        style.configure("SidebarSub.TLabel", background="#162332", foreground="#b7c4cc", font=("Segoe UI", 9))
        style.configure("Nav.TButton", font=("Segoe UI", 10, "bold"), padding=(14, 10), anchor="w")
        style.configure("Accent.TButton", font=("Segoe UI", 10, "bold"), padding=(12, 8))
        style.configure("Danger.TButton", font=("Segoe UI", 10, "bold"), padding=(12, 8))
        style.configure("Ghost.TButton", font=("Segoe UI", 10), padding=(10, 7))
        style.map("Accent.TButton", background=[("active", "#0c7a57"), ("!disabled", "#16a06d")], foreground=[("!disabled", "#ffffff")])
        style.map("Danger.TButton", background=[("active", "#9e2b25"), ("!disabled", "#c83d34")], foreground=[("!disabled", "#ffffff")])

    def build_sidebar(self):
        sidebar = ttk.Frame(self.shell, style="Sidebar.TFrame", padding=(16, 18))
        sidebar.grid(row=0, column=0, sticky="ns")

        ttk.Label(sidebar, text="Kasir UMKM", style="SidebarTitle.TLabel").pack(anchor="w")
        ttk.Label(sidebar, text="POS Serbaguna", style="SidebarSub.TLabel").pack(anchor="w", pady=(2, 18))

        self.nav_buttons = {}
        for key, label in (
            ("home", "Halaman Utama"),
            ("cashier", "Kasir"),
            ("products", "Manajemen Produk"),
            ("reports", "Laporan"),
        ):
            button = ttk.Button(sidebar, text=label, style="Nav.TButton", command=lambda page=key: self.show_page(page))
            button.pack(fill="x", pady=4)
            self.nav_buttons[key] = button

        ttk.Frame(sidebar, style="Sidebar.TFrame").pack(fill="both", expand=True)
        self.clock_label = ttk.Label(sidebar, text="", style="SidebarSub.TLabel", justify="left")
        self.clock_label.pack(anchor="w", pady=(18, 0))

    def build_pages(self):
        self.page_holder = ttk.Frame(self.shell, style="Page.TFrame", padding=18)
        self.page_holder.grid(row=0, column=1, sticky="nsew")
        self.page_holder.rowconfigure(0, weight=1)
        self.page_holder.columnconfigure(0, weight=1)

        self.pages = {}
        self.pages["home"] = self.build_home_page()
        self.pages["cashier"] = self.build_cashier_page()
        self.pages["products"] = self.build_products_page()
        self.pages["reports"] = self.build_reports_page()

    def page(self):
        frame = ttk.Frame(self.page_holder, style="Page.TFrame")
        frame.grid(row=0, column=0, sticky="nsew")
        return frame

    def build_home_page(self):
        page = self.page()
        page.columnconfigure((0, 1, 2), weight=1)
        page.rowconfigure(2, weight=1)

        ttk.Label(page, text="Halaman Utama", style="Title.TLabel").grid(row=0, column=0, columnspan=3, sticky="w")
        ttk.Label(page, text="Pantau transaksi, stok, dan aktivitas toko dari satu layar.", style="Sub.TLabel").grid(
            row=1, column=0, columnspan=3, sticky="w", pady=(2, 14)
        )

        self.metric_sales = self.metric_card(page, "Omzet Hari Ini", "Rp0", 0)
        self.metric_transactions = self.metric_card(page, "Transaksi", "0", 1)
        self.metric_stock = self.metric_card(page, "Produk Stok Menipis", "0", 2)

        panel = ttk.Frame(page, style="Panel.TFrame", padding=16)
        panel.grid(row=3, column=0, columnspan=2, sticky="nsew", pady=(14, 0), padx=(0, 8))
        panel.rowconfigure(1, weight=1)
        panel.columnconfigure(0, weight=1)
        ttk.Label(panel, text="Transaksi Terbaru", style="PanelTitle.TLabel").grid(row=0, column=0, sticky="w")
        self.recent_table = ttk.Treeview(panel, columns=("time", "method", "total"), show="headings", height=10)
        self.recent_table.heading("time", text="Waktu")
        self.recent_table.heading("method", text="Metode")
        self.recent_table.heading("total", text="Total")
        self.recent_table.column("time", width=90)
        self.recent_table.column("method", width=90)
        self.recent_table.column("total", anchor="e", width=120)
        self.recent_table.grid(row=1, column=0, sticky="nsew", pady=(12, 0))

        quick = ttk.Frame(page, style="Panel.TFrame", padding=16)
        quick.grid(row=3, column=2, sticky="nsew", pady=(14, 0), padx=(8, 0))
        quick.columnconfigure(0, weight=1)
        ttk.Label(quick, text="Aksi Cepat", style="PanelTitle.TLabel").grid(row=0, column=0, sticky="w")
        ttk.Button(quick, text="Buka Kasir", style="Accent.TButton", command=lambda: self.show_page("cashier")).grid(row=1, column=0, sticky="ew", pady=(14, 8))
        ttk.Button(quick, text="Tambah Produk", command=lambda: self.show_page("products")).grid(row=2, column=0, sticky="ew", pady=8)
        ttk.Button(quick, text="Lihat Laporan", command=lambda: self.show_page("reports")).grid(row=3, column=0, sticky="ew", pady=8)

        self.low_stock_text = tk.Text(quick, height=9, bg="#f6f9fb", fg="#172026", relief="flat", font=("Segoe UI", 10))
        self.low_stock_text.grid(row=4, column=0, sticky="nsew", pady=(14, 0))
        self.low_stock_text.configure(state="disabled")
        return page

    def metric_card(self, parent, label, value, column):
        card = ttk.Frame(parent, style="Panel.TFrame", padding=16)
        card.grid(row=2, column=column, sticky="ew", padx=(0 if column == 0 else 8, 0 if column == 2 else 8))
        ttk.Label(card, text=label, style="Muted.TLabel").pack(anchor="w")
        metric = ttk.Label(card, text=value, style="Metric.TLabel")
        metric.pack(anchor="w", pady=(8, 0))
        return metric

    def build_cashier_page(self):
        page = self.page()
        page.columnconfigure(0, weight=6)
        page.columnconfigure(1, weight=7)
        page.rowconfigure(1, weight=1)

        ttk.Label(page, text="Kasir", style="PageTitle.TLabel").grid(row=0, column=0, columnspan=2, sticky="w", pady=(0, 12))

        order = ttk.Frame(page, style="Panel.TFrame", padding=14)
        order.grid(row=1, column=0, sticky="nsew", padx=(0, 8))
        order.rowconfigure(1, weight=1)
        order.columnconfigure(0, weight=1)

        top = ttk.Frame(order, style="Panel.TFrame")
        top.grid(row=0, column=0, sticky="ew")
        top.columnconfigure(0, weight=1)
        ttk.Label(top, text="Pesanan Saat Ini", style="PanelTitle.TLabel").grid(row=0, column=0, sticky="w")
        ttk.Button(top, text="Kosongkan", style="Danger.TButton", command=self.clear_cart).grid(row=0, column=1, sticky="e")

        self.cart_table = ttk.Treeview(order, columns=("name", "qty", "price", "total"), show="headings", height=13)
        for col, text in (("name", "Item"), ("qty", "Qty"), ("price", "Harga"), ("total", "Total")):
            self.cart_table.heading(col, text=text)
        self.cart_table.column("name", width=190)
        self.cart_table.column("qty", width=45, anchor="center")
        self.cart_table.column("price", width=100, anchor="e")
        self.cart_table.column("total", width=110, anchor="e")
        self.cart_table.grid(row=1, column=0, sticky="nsew", pady=(12, 10))

        qty_bar = ttk.Frame(order, style="Panel.TFrame")
        qty_bar.grid(row=2, column=0, sticky="ew")
        ttk.Button(qty_bar, text="-", command=lambda: self.change_selected_qty(-1)).pack(side="left", fill="x", expand=True, padx=(0, 5))
        ttk.Button(qty_bar, text="+", command=lambda: self.change_selected_qty(1)).pack(side="left", fill="x", expand=True, padx=5)
        ttk.Button(qty_bar, text="Hapus Item", style="Danger.TButton", command=self.remove_selected_cart).pack(side="left", fill="x", expand=True, padx=(5, 0))

        self.build_payment_box(order).grid(row=3, column=0, sticky="ew", pady=(12, 0))

        catalog = ttk.Frame(page, style="Panel.TFrame", padding=14)
        catalog.grid(row=1, column=1, sticky="nsew", padx=(8, 0))
        catalog.rowconfigure(2, weight=1)
        catalog.columnconfigure(0, weight=1)

        ttk.Label(catalog, text="Katalog Produk", style="PanelTitle.TLabel").grid(row=0, column=0, sticky="w")
        filters = ttk.Frame(catalog, style="Panel.TFrame")
        filters.grid(row=1, column=0, sticky="ew", pady=(12, 8))
        filters.columnconfigure(0, weight=1)
        ttk.Entry(filters, textvariable=self.search_var).grid(row=0, column=0, sticky="ew", padx=(0, 8))
        ttk.Combobox(filters, textvariable=self.category_filter_var, values=("Semua",) + CATEGORIES, state="readonly", width=14).grid(row=0, column=1)
        self.search_var.trace_add("write", lambda *_: self.refresh_product_cards())
        self.category_filter_var.trace_add("write", lambda *_: self.refresh_product_cards())

        self.catalog_canvas = tk.Canvas(catalog, bg="#ffffff", highlightthickness=0)
        self.catalog_scroll = ttk.Scrollbar(catalog, orient="vertical", command=self.catalog_canvas.yview)
        self.product_cards_frame = ttk.Frame(self.catalog_canvas, style="Panel.TFrame")
        self.product_cards_frame.bind("<Configure>", lambda _event: self.catalog_canvas.configure(scrollregion=self.catalog_canvas.bbox("all")))
        self.catalog_canvas.create_window((0, 0), window=self.product_cards_frame, anchor="nw")
        self.catalog_canvas.configure(yscrollcommand=self.catalog_scroll.set)
        self.catalog_canvas.grid(row=2, column=0, sticky="nsew")
        self.catalog_scroll.grid(row=2, column=1, sticky="ns")

        return page

    def build_payment_box(self, parent):
        box = ttk.Frame(parent, style="Soft.TFrame", padding=12)
        box.columnconfigure(1, weight=1)

        self.add_labeled_entry(box, "Diskon (%)", self.discount_var, 0)
        self.add_labeled_entry(box, "Pajak (%)", self.tax_var, 1)
        ttk.Label(box, text="Metode", style="SoftMuted.TLabel").grid(row=2, column=0, sticky="w", pady=3)
        ttk.Combobox(box, textvariable=self.payment_method_var, values=PAYMENT_METHODS, state="readonly").grid(row=2, column=1, sticky="ew", pady=3)
        self.paid_entry = self.add_labeled_entry(box, "Dibayar", self.paid_var, 3)

        self.subtotal_label = ttk.Label(box, text="Rp0", style="Text.TLabel")
        self.discount_label = ttk.Label(box, text="Rp0", style="Text.TLabel")
        self.tax_label = ttk.Label(box, text="Rp0", style="Text.TLabel")
        self.total_label = ttk.Label(box, text="Rp0", style="PanelTitle.TLabel")
        self.change_label = ttk.Label(box, text="Rp0", style="PanelTitle.TLabel")

        self.add_summary(box, "Subtotal", self.subtotal_label, 4)
        self.add_summary(box, "Diskon", self.discount_label, 5)
        self.add_summary(box, "Pajak", self.tax_label, 6)
        self.add_summary(box, "Total", self.total_label, 7)
        self.add_summary(box, "Kembalian", self.change_label, 8)
        ttk.Button(box, text="Selesaikan Transaksi", style="Accent.TButton", command=self.checkout).grid(row=9, column=0, columnspan=2, sticky="ew", pady=(10, 0))

        self.discount_var.trace_add("write", lambda *_: self.refresh_totals())
        self.tax_var.trace_add("write", lambda *_: self.refresh_totals())
        self.paid_var.trace_add("write", lambda *_: self.refresh_totals())
        self.payment_method_var.trace_add("write", lambda *_: self.on_payment_method_changed())
        return box

    def build_products_page(self):
        page = self.page()
        page.columnconfigure(0, weight=4)
        page.columnconfigure(1, weight=6)
        page.rowconfigure(1, weight=1)

        ttk.Label(page, text="Manajemen Produk", style="PageTitle.TLabel").grid(row=0, column=0, columnspan=2, sticky="w", pady=(0, 12))

        form = ttk.Frame(page, style="Panel.TFrame", padding=16)
        form.grid(row=1, column=0, sticky="nsew", padx=(0, 8))
        form.columnconfigure(1, weight=1)

        ttk.Label(form, text="Tambah Produk", style="PanelTitle.TLabel").grid(row=0, column=0, columnspan=2, sticky="w")
        self.add_labeled_entry(form, "Nama", self.name_var, 1)
        self.add_labeled_entry(form, "Harga", self.price_var, 2)
        self.add_labeled_entry(form, "Stok", self.stock_var, 3)
        ttk.Label(form, text="Kategori", style="Text.TLabel").grid(row=4, column=0, sticky="w", pady=4)
        ttk.Combobox(form, textvariable=self.category_var, values=CATEGORIES, state="readonly").grid(row=4, column=1, sticky="ew", pady=4)
        ttk.Button(form, text="Pilih Foto Produk", command=self.choose_new_product_photo).grid(row=5, column=0, columnspan=2, sticky="ew", pady=(10, 4))
        self.photo_status_label = ttk.Label(form, text="Foto produk belum dipilih", style="Muted.TLabel")
        self.photo_status_label.grid(row=6, column=0, columnspan=2, sticky="w")
        ttk.Button(form, text="Tambah Produk", style="Accent.TButton", command=self.add_product).grid(row=7, column=0, columnspan=2, sticky="ew", pady=(14, 6))
        ttk.Button(form, text="Reset Produk Bawaan", style="Danger.TButton", command=self.reset_products).grid(row=8, column=0, columnspan=2, sticky="ew")

        self.product_preview = ttk.Label(form, text="Preview foto", style="Muted.TLabel", anchor="center")
        self.product_preview.grid(row=9, column=0, columnspan=2, sticky="nsew", pady=(18, 0))

        table_panel = ttk.Frame(page, style="Panel.TFrame", padding=16)
        table_panel.grid(row=1, column=1, sticky="nsew", padx=(8, 0))
        table_panel.rowconfigure(1, weight=1)
        table_panel.columnconfigure(0, weight=1)
        ttk.Label(table_panel, text="Daftar Produk", style="PanelTitle.TLabel").grid(row=0, column=0, sticky="w")

        self.product_table = ttk.Treeview(table_panel, columns=("name", "category", "price", "stock", "photo"), show="headings", height=16)
        for col, text in (("name", "Nama"), ("category", "Kategori"), ("price", "Harga"), ("stock", "Stok"), ("photo", "Foto")):
            self.product_table.heading(col, text=text)
        self.product_table.column("name", width=180)
        self.product_table.column("category", width=100)
        self.product_table.column("price", width=100, anchor="e")
        self.product_table.column("stock", width=60, anchor="center")
        self.product_table.column("photo", width=55, anchor="center")
        self.product_table.grid(row=1, column=0, sticky="nsew", pady=(12, 10))
        self.product_table.bind("<<TreeviewSelect>>", lambda _event: self.show_selected_product_photo())

        table_actions = ttk.Frame(table_panel, style="Panel.TFrame")
        table_actions.grid(row=2, column=0, sticky="ew")
        ttk.Button(table_actions, text="Ganti Foto", command=self.update_selected_product_photo).pack(side="left", fill="x", expand=True, padx=(0, 6))
        ttk.Button(table_actions, text="Masukkan ke Kasir", style="Accent.TButton", command=self.add_selected_to_cart).pack(side="left", fill="x", expand=True, padx=6)
        ttk.Button(table_actions, text="Hapus Produk", style="Danger.TButton", command=self.delete_selected_product).pack(side="left", fill="x", expand=True, padx=(6, 0))
        return page

    def build_reports_page(self):
        page = self.page()
        page.columnconfigure(0, weight=1)
        page.rowconfigure(1, weight=1)

        ttk.Label(page, text="Laporan Penjualan", style="PageTitle.TLabel").grid(row=0, column=0, sticky="w", pady=(0, 12))

        panel = ttk.Frame(page, style="Panel.TFrame", padding=16)
        panel.grid(row=1, column=0, sticky="nsew")
        panel.rowconfigure(1, weight=1)
        panel.columnconfigure(0, weight=1)

        top = ttk.Frame(panel, style="Panel.TFrame")
        top.grid(row=0, column=0, sticky="ew")
        ttk.Label(top, text="Riwayat Transaksi", style="PanelTitle.TLabel").pack(side="left")
        ttk.Button(top, text="Hapus Riwayat", style="Danger.TButton", command=self.clear_history).pack(side="right")

        self.report_table = ttk.Treeview(panel, columns=("date", "time", "method", "items", "total"), show="headings", height=18)
        for col, text in (("date", "Tanggal"), ("time", "Jam"), ("method", "Metode"), ("items", "Item"), ("total", "Total")):
            self.report_table.heading(col, text=text)
        self.report_table.column("date", width=110)
        self.report_table.column("time", width=80)
        self.report_table.column("method", width=100)
        self.report_table.column("items", width=70, anchor="center")
        self.report_table.column("total", width=130, anchor="e")
        self.report_table.grid(row=1, column=0, sticky="nsew", pady=(12, 12))

        actions = ttk.Frame(panel, style="Panel.TFrame")
        actions.grid(row=2, column=0, sticky="ew")
        ttk.Button(actions, text="Simpan Laporan TXT", command=self.export_report).pack(side="left")
        self.report_summary_label = ttk.Label(actions, text="", style="Text.TLabel")
        self.report_summary_label.pack(side="right")
        return page

    def add_labeled_entry(self, parent, label, variable, row):
        ttk.Label(parent, text=label, style="Text.TLabel").grid(row=row, column=0, sticky="w", pady=4)
        entry = ttk.Entry(parent, textvariable=variable)
        entry.grid(row=row, column=1, sticky="ew", pady=4)
        return entry

    def add_summary(self, parent, label, value_label, row):
        ttk.Label(parent, text=label, style="SoftMuted.TLabel").grid(row=row, column=0, sticky="w", pady=3)
        value_label.grid(row=row, column=1, sticky="e", pady=3)

    def show_page(self, key):
        for page in self.pages.values():
            page.grid_remove()
        self.pages[key].grid()
        self.current_page = key
        if key == "cashier":
            self.refresh_product_cards()
        if key == "products":
            self.refresh_products_table()

    def refresh_all(self):
        self.refresh_home()
        self.refresh_products_table()
        self.refresh_product_cards()
        self.refresh_cart()
        self.refresh_reports()

    def refresh_home(self):
        today_items = [item for item in self.history if item.get("date") == today_label()]
        revenue = sum(item.get("total", 0) for item in today_items)
        low_stock = [product for product in self.products if product.get("stock", 0) <= 5]

        self.metric_sales.configure(text=rupiah(revenue))
        self.metric_transactions.configure(text=str(len(today_items)))
        self.metric_stock.configure(text=str(len(low_stock)))

        self.recent_table.delete(*self.recent_table.get_children())
        for transaction in self.history[:10]:
            self.recent_table.insert(
                "",
                "end",
                values=(transaction.get("time", "-"), transaction.get("payment_method", "Tunai"), rupiah(transaction.get("total", 0))),
            )

        self.low_stock_text.configure(state="normal")
        self.low_stock_text.delete("1.0", "end")
        if not low_stock:
            self.low_stock_text.insert("1.0", "Semua stok masih aman.")
        else:
            for product in low_stock:
                self.low_stock_text.insert("end", f"{product['name']} - stok {product['stock']}\n")
        self.low_stock_text.configure(state="disabled")

    def refresh_products_table(self):
        self.product_table.delete(*self.product_table.get_children())
        for product in self.products:
            self.product_table.insert(
                "",
                "end",
                iid=product["id"],
                values=(
                    product["name"],
                    product.get("category", "Lainnya"),
                    rupiah(product["price"]),
                    product["stock"],
                    "Ada" if product.get("photo") else "-",
                ),
            )

    def refresh_product_cards(self):
        for child in self.product_cards_frame.winfo_children():
            child.destroy()

        query = self.search_var.get().strip().lower()
        category = self.category_filter_var.get()
        filtered = [
            product for product in self.products
            if (not query or query in product["name"].lower())
            and (category == "Semua" or product.get("category") == category)
        ]

        if not filtered:
            ttk.Label(self.product_cards_frame, text="Produk tidak ditemukan.", style="Muted.TLabel").grid(row=0, column=0, padx=10, pady=10)
            return

        for index, product in enumerate(filtered):
            row = index // 3
            col = index % 3
            card = ttk.Frame(self.product_cards_frame, style="Soft.TFrame", padding=10)
            card.grid(row=row, column=col, sticky="nsew", padx=6, pady=6)
            self.product_cards_frame.columnconfigure(col, weight=1)

            image = self.load_product_image(product.get("photo"), (96, 74))
            if image:
                image_label = ttk.Label(card, image=image, style="SoftMuted.TLabel")
                image_label.image = image
            else:
                image_label = ttk.Label(card, text="No Photo", style="SoftMuted.TLabel", anchor="center")
            image_label.pack(fill="x")
            ttk.Label(card, text=product["name"], style="SoftMuted.TLabel").pack(anchor="w", pady=(8, 2))
            ttk.Label(card, text=rupiah(product["price"]), style="SoftMuted.TLabel").pack(anchor="w")
            ttk.Label(card, text=f"Stok {product['stock']}", style="SoftMuted.TLabel").pack(anchor="w", pady=(0, 8))
            ttk.Button(card, text="Tambah", style="Accent.TButton", command=lambda product_id=product["id"]: self.add_to_cart(product_id)).pack(fill="x")

    def refresh_cart(self):
        self.cart_table.delete(*self.cart_table.get_children())
        for item in self.cart.values():
            self.cart_table.insert(
                "",
                "end",
                iid=item["id"],
                values=(item["name"], item["qty"], rupiah(item["price"]), rupiah(item["qty"] * item["price"])),
            )
        self.refresh_totals()

    def refresh_totals(self):
        subtotal, discount, tax, total, paid, change = self.calculate_totals()
        if self.payment_method_var.get() != "Tunai" and not self.syncing_payment:
            self.syncing_payment = True
            self.paid_var.set(str(int(total)))
            self.syncing_payment = False
            paid = total
            change = 0
        self.subtotal_label.configure(text=rupiah(subtotal))
        self.discount_label.configure(text=rupiah(discount))
        self.tax_label.configure(text=rupiah(tax))
        self.total_label.configure(text=rupiah(total))
        self.change_label.configure(text=rupiah(change))

    def refresh_reports(self):
        self.report_table.delete(*self.report_table.get_children())
        revenue = 0
        for transaction in self.history:
            revenue += transaction.get("total", 0)
            item_count = sum(item.get("qty", 0) for item in transaction.get("items", []))
            self.report_table.insert(
                "",
                "end",
                values=(
                    transaction.get("date", "-"),
                    transaction.get("time", "-"),
                    transaction.get("payment_method", "Tunai"),
                    item_count,
                    rupiah(transaction.get("total", 0)),
                ),
            )
        self.report_summary_label.configure(text=f"{len(self.history)} transaksi | {rupiah(revenue)}")

    def calculate_totals(self):
        subtotal = sum(item["price"] * item["qty"] for item in self.cart.values())
        discount_rate = min(self.safe_float(self.discount_var.get()), 100) / 100
        tax_rate = min(self.safe_float(self.tax_var.get()), 100) / 100
        discount = subtotal * discount_rate
        tax = (subtotal - discount) * tax_rate
        total = subtotal - discount + tax
        paid = self.safe_float(self.paid_var.get())
        if self.payment_method_var.get() != "Tunai":
            paid = total
        change = max(paid - total, 0)
        return subtotal, discount, tax, total, paid, change

    def on_payment_method_changed(self):
        if self.payment_method_var.get() == "Tunai":
            self.paid_entry.configure(state="normal")
        else:
            _subtotal, _discount, _tax, total, _paid, _change = self.calculate_totals()
            self.paid_var.set(str(int(total)))
            self.paid_entry.configure(state="disabled")
        self.refresh_totals()

    def add_product(self):
        name = self.name_var.get().strip()
        price = self.safe_float(self.price_var.get())
        stock = int(self.safe_float(self.stock_var.get()))
        category = self.category_var.get() or "Lainnya"

        if not name or price <= 0 or stock < 0:
            messagebox.showwarning("Data belum lengkap", "Isi nama, harga, dan stok produk dengan benar.")
            return

        product_id = f"p-{datetime.now().strftime('%Y%m%d%H%M%S%f')}"
        photo = self.copy_product_photo(self.selected_photo_path, product_id) if self.selected_photo_path else ""
        self.products.append({"id": product_id, "name": name, "category": category, "price": price, "stock": stock, "photo": photo})
        self.save_data()

        self.name_var.set("")
        self.price_var.set("")
        self.stock_var.set("")
        self.selected_photo_path = ""
        self.photo_status_label.configure(text="Foto produk belum dipilih")
        self.refresh_all()

    def choose_new_product_photo(self):
        path = filedialog.askopenfilename(
            title="Pilih Foto Produk",
            filetypes=(("Gambar", "*.png *.gif *.jpg *.jpeg *.bmp"), ("Semua file", "*.*")),
        )
        if path:
            self.selected_photo_path = path
            self.photo_status_label.configure(text=f"Foto dipilih: {os.path.basename(path)}")

    def update_selected_product_photo(self):
        product = self.selected_product()
        if not product:
            messagebox.showinfo("Pilih produk", "Pilih produk yang ingin diberi foto terlebih dahulu.")
            return

        path = filedialog.askopenfilename(
            title="Pilih Foto Produk",
            filetypes=(("Gambar", "*.png *.gif *.jpg *.jpeg *.bmp"), ("Semua file", "*.*")),
        )
        if not path:
            return

        product["photo"] = self.copy_product_photo(path, product["id"])
        self.save_data()
        self.refresh_all()
        self.product_table.selection_set(product["id"])
        self.show_selected_product_photo()

    def copy_product_photo(self, source_path, product_id):
        os.makedirs(IMAGE_DIR, exist_ok=True)
        extension = os.path.splitext(source_path)[1].lower() or ".png"
        target = os.path.join(IMAGE_DIR, f"{product_id}{extension}")
        if os.path.abspath(source_path) != os.path.abspath(target):
            shutil.copy2(source_path, target)
        return target

    def show_selected_product_photo(self):
        product = self.selected_product()
        if not product or not product.get("photo"):
            self.product_preview.configure(image="", text="Preview foto")
            return

        image = self.load_product_image(product["photo"], (220, 160))
        if image:
            self.product_preview.configure(image=image, text="")
            self.product_preview.image = image
        else:
            self.product_preview.configure(image="", text=f"Foto tersimpan:\n{os.path.basename(product['photo'])}")

    def load_product_image(self, path, size):
        if not path or not os.path.exists(path):
            return None

        cache_key = f"{path}:{size[0]}x{size[1]}:{os.path.getmtime(path)}"
        if cache_key in self.image_cache:
            return self.image_cache[cache_key]

        try:
            if Image and ImageTk:
                image = Image.open(path)
                image.thumbnail(size)
                photo = ImageTk.PhotoImage(image)
            else:
                photo = tk.PhotoImage(file=path)
                scale = max(photo.width() // size[0], photo.height() // size[1], 1)
                if scale > 1:
                    photo = photo.subsample(scale, scale)
            self.image_cache[cache_key] = photo
            return photo
        except Exception:
            return None

    def add_selected_to_cart(self):
        product = self.selected_product()
        if not product:
            messagebox.showinfo("Pilih produk", "Pilih produk dari tabel terlebih dahulu.")
            return
        self.add_to_cart(product["id"])
        self.show_page("cashier")

    def add_to_cart(self, product_id):
        product = self.find_product(product_id)
        if not product:
            return
        if product["stock"] <= 0:
            messagebox.showwarning("Stok habis", "Produk ini sedang habis.")
            return

        product["stock"] -= 1
        if product_id not in self.cart:
            self.cart[product_id] = {"id": product_id, "name": product["name"], "price": product["price"], "qty": 0}
        self.cart[product_id]["qty"] += 1
        self.save_data()
        self.refresh_all()

    def change_selected_qty(self, delta):
        item = self.selected_cart_item()
        if not item:
            return
        product = self.find_product(item["id"])
        if not product:
            return
        if delta > 0 and product["stock"] <= 0:
            messagebox.showwarning("Stok habis", "Stok produk tidak cukup.")
            return
        if delta > 0:
            product["stock"] -= 1
            item["qty"] += 1
        else:
            product["stock"] += 1
            item["qty"] -= 1
            if item["qty"] <= 0:
                self.cart.pop(item["id"], None)
        self.save_data()
        self.refresh_all()

    def remove_selected_cart(self):
        item = self.selected_cart_item()
        if not item:
            return
        product = self.find_product(item["id"])
        if product:
            product["stock"] += item["qty"]
        self.cart.pop(item["id"], None)
        self.save_data()
        self.refresh_all()

    def clear_cart(self):
        for item in self.cart.values():
            product = self.find_product(item["id"])
            if product:
                product["stock"] += item["qty"]
        self.cart.clear()
        self.save_data()
        self.refresh_all()

    def delete_selected_product(self):
        product = self.selected_product()
        if not product:
            messagebox.showinfo("Pilih produk", "Pilih produk yang ingin dihapus.")
            return
        if product["id"] in self.cart:
            messagebox.showwarning("Produk sedang dipakai", "Hapus produk dari keranjang terlebih dahulu.")
            return
        if not messagebox.askyesno("Hapus produk", f"Hapus {product['name']} dari daftar produk?"):
            return
        self.products = [item for item in self.products if item["id"] != product["id"]]
        self.save_data()
        self.refresh_all()

    def checkout(self):
        if not self.cart:
            messagebox.showinfo("Keranjang kosong", "Masukkan produk ke keranjang terlebih dahulu.")
            return

        subtotal, discount, tax, total, paid, change = self.calculate_totals()
        if paid < total:
            messagebox.showwarning("Pembayaran kurang", "Uang dibayar belum mencukupi total transaksi.")
            return

        transaction = {
            "id": datetime.now().strftime("%Y%m%d%H%M%S"),
            "date": today_label(),
            "time": datetime.now().strftime("%H:%M"),
            "payment_method": self.payment_method_var.get(),
            "items": [item.copy() for item in self.cart.values()],
            "subtotal": subtotal,
            "discount": discount,
            "tax": tax,
            "total": total,
            "paid": paid,
            "change": change,
        }
        self.history.insert(0, transaction)
        self.cart.clear()
        self.save_data()
        self.show_receipt(transaction)
        self.paid_var.set("0")
        self.refresh_all()

    def show_receipt(self, transaction):
        lines = [
            "TOKO MANDIRI",
            "Kasir Serbaguna",
            "-" * 34,
            f"No      : {transaction['id']}",
            f"Tanggal : {transaction['date']} {transaction['time']}",
            f"Metode  : {transaction.get('payment_method', 'Tunai')}",
            "-" * 34,
        ]
        for item in transaction["items"]:
            lines.append(item["name"])
            lines.append(f"  {item['qty']} x {rupiah(item['price']):>12} {rupiah(item['qty'] * item['price']):>12}")
        lines.extend([
            "-" * 34,
            f"Subtotal  : {rupiah(transaction['subtotal'])}",
            f"Diskon    : {rupiah(transaction['discount'])}",
            f"Pajak     : {rupiah(transaction['tax'])}",
            f"TOTAL     : {rupiah(transaction['total'])}",
            f"Dibayar   : {rupiah(transaction['paid'])}",
            f"Kembalian : {rupiah(transaction['change'])}",
            "-" * 34,
            "Terima kasih.",
        ])

        receipt = tk.Toplevel(self.root)
        receipt.title("Struk Transaksi")
        receipt.geometry("360x560")
        text = tk.Text(receipt, bg="#ffffff", fg="#172026", font=("Consolas", 10), padx=12, pady=12)
        text.pack(fill="both", expand=True)
        text.insert("1.0", "\n".join(lines))
        text.configure(state="disabled")
        ttk.Button(receipt, text="Simpan Struk", style="Accent.TButton", command=lambda: self.save_receipt("\n".join(lines))).pack(fill="x", padx=12, pady=12)

    def save_receipt(self, content):
        filename = f"struk_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
        with open(filename, "w", encoding="utf-8") as file:
            file.write(content)
        messagebox.showinfo("Struk tersimpan", f"Struk disimpan sebagai {filename}")

    def export_report(self):
        filename = f"laporan_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
        with open(filename, "w", encoding="utf-8") as file:
            file.write("LAPORAN PENJUALAN\n")
            file.write("=" * 36 + "\n")
            for transaction in self.history:
                file.write(
                    f"{transaction.get('date')} {transaction.get('time')} | "
                    f"{transaction.get('payment_method', 'Tunai')} | {rupiah(transaction.get('total', 0))}\n"
                )
        messagebox.showinfo("Laporan tersimpan", f"Laporan disimpan sebagai {filename}")

    def clear_history(self):
        if not messagebox.askyesno("Hapus riwayat", "Hapus semua riwayat transaksi?"):
            return
        self.history.clear()
        self.save_data()
        self.refresh_all()

    def reset_products(self):
        if not messagebox.askyesno("Reset produk", "Kembalikan daftar produk ke bawaan aplikasi?"):
            return
        self.clear_cart()
        self.products = [item.copy() for item in DEFAULT_PRODUCTS]
        self.save_data()
        self.refresh_all()

    def selected_product(self):
        selected = self.product_table.selection()
        if not selected:
            return None
        return self.find_product(selected[0])

    def selected_cart_item(self):
        selected = self.cart_table.selection()
        if not selected:
            return None
        return self.cart.get(selected[0])

    def find_product(self, product_id):
        return next((item for item in self.products if item["id"] == product_id), None)

    def tick_clock(self):
        self.clock_label.configure(text=datetime.now().strftime("%A\n%d %B %Y\n%H:%M:%S"))
        self.root.after(1000, self.tick_clock)

    @staticmethod
    def safe_float(value):
        try:
            return float(value)
        except ValueError:
            return 0


if __name__ == "__main__":
    app_root = tk.Tk()
    KasirApp(app_root)
    app_root.mainloop()
