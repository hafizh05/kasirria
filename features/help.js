export function helpView() {
  const functions = [
    ["Beranda", "Melihat ringkasan toko, stok menipis, penjualan hari ini, dan tombol cepat untuk operasional fashion."],
    ["Jualan", "Mencatat transaksi kasir dengan pembayaran Tunai atau QRIS untuk pakaian dan aksesoris."],
    ["Pesanan", "Mengubah status pesanan pelanggan dan mencetak ulang struk transaksi."],
    ["Produk", "Menambah, mengedit, menyembunyikan, dan menandai produk favorit seperti blouse, jeans, dan tas."],
    ["Stok", "Mencatat stok masuk, stok keluar, barang rusak, atau koreksi stok untuk berbagai ukuran."],
    ["Laporan", "Melihat penjualan, laba, transaksi, export Excel, dan tutup kas harian toko."],
    ["Uang Usaha", "Mencatat biaya usaha dan menghitung modal produk fashion."],
    ["Pengguna", "Membuat akun Owner/Admin/Kasir/Karyawan dan menggunakan password untuk login."],
    ["Pengaturan", "Mengubah nama toko, QRIS, ukuran struk, dan cara login."],
  ];

  const steps = [
    ["Mulai jualan", "Buka Jualan, pilih produk fashion, isi nama pelanggan jika perlu, pilih Tunai/QRIS, masukkan uang diterima, lalu simpan transaksi."],
    ["Tambah produk", "Buka Produk, isi nama produk, kategori, harga jual, modal, stok, satuan, lalu tekan Simpan Produk."],
    ["Edit produk", "Buka Produk, tekan Edit pada produk, ubah data yang diperlukan, lalu tekan Simpan Perubahan."],
    ["Hitung modal", "Buka Uang Usaha, isi total modal bahan, jumlah produk jadi, dan harga jual. Jika ingin dipakai, pilih produk lalu tekan Pakai HPP Ini ke Produk."],
    ["Atur stok", "Buka Stok, pilih produk, pilih Stok Masuk atau Stok Keluar/Rusak, isi jumlah dan catatan, lalu simpan."],
    ["Tutup kas", "Buka Laporan, tekan Tutup Kas Hari Ini, isi uang tunai fisik, lalu sistem menghitung selisih kas."],
    ["Cetak struk", "Setelah transaksi disimpan, pilih cetak struk. Bisa juga buka Pesanan lalu tekan tombol Struk."],
    ["Tambah kasir", "Buka Pengguna, isi nama, pilih akses Kasir/Admin/Owner/Karyawan, buat password, lalu simpan pengguna."],
    ["Pasang QRIS", "Buka Pengaturan, isi nama QRIS, atas nama, upload foto QRIS, lalu simpan. QRIS akan muncul saat pembayaran QRIS dipilih."],
  ];

  return `
    <div class="grid-two">
      <section class="panel">
        <div class="panel-head"><h2>Fungsi Menu</h2></div>
        <p class="feature-help">Ringkasan fungsi setiap menu di aplikasi kasir.</p>
        <div class="list">
          ${functions.map(([title, detail]) => `
            <div class="list-item">
              <div><strong>${title}</strong><small>${detail}</small></div>
            </div>
          `).join("")}
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>Cara Pakai Singkat</h2></div>
        <div class="help-steps">
          ${steps.map(([title, detail]) => `<article><strong>${title}</strong><span>${detail}</span></article>`).join("")}
        </div>
      </section>
    </div>
  `;
}

export function bindHelp() {}
