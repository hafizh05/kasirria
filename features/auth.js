import { store, saveData, addActivity } from "../core/store.js";
import { escapeHtml, uid } from "../core/helpers.js";
import { login } from "../core/auth.js";

/**
 * Halaman login pengguna.
 * callbacks:
 *  - onLoginSuccess()   dipanggil setelah login berhasil
 *  - onGoRegister()     dipanggil saat pengguna menekan "Daftar akun baru"
 *  - afterRender()      dipanggil setelah HTML dirender (mis. untuk bind tombol install PWA)
 */
export function renderLogin(app, { onLoginSuccess, onGoRegister, afterRender } = {}) {
  app.className = "login-app";
  const activeUsers = store.data.users.filter((user) => user.active !== false);

  app.innerHTML = `
    <main class="login-screen">
      <section class="login-hero">
        <span class="login-kicker">Kasirria</span>
        <h1>Login User</h1>
        <p>Masuk dengan username dan password.</p>
      </section>
      <section class="login-card">
        <div class="login-card-top"></div>
        <div class="brand login-brand">
          <span class="brand-mark">F</span>
          <div><strong>Login User</strong><small>Silakan masuk untuk melanjutkan</small></div>
        </div>
        <form id="loginForm" class="form-grid">
          <label class="input-shell">
            <span>Username</span>
            <input id="loginUsername" autocomplete="username" required placeholder="Masukkan username">
          </label>
          <label class="input-shell">
            <span>Password</span>
            <input id="loginPassword" type="password" autocomplete="current-password" required placeholder="Masukkan password">
          </label>
          <div id="loginError" class="form-error" style="color:var(--danger);min-height:1.2em"></div>
          <button class="primary full" type="submit">[ LOGIN ]</button>
        </form>
        <p class="form-hint login-switch">
          Belum punya akun?
          <button type="button" id="goRegisterButton" class="link-button">Register User Baru</button>
        </p>
      </section>
    </main>
  `;

  afterRender?.();

  document.getElementById("loginForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;
    const errorEl = document.getElementById("loginError");
    errorEl.textContent = "";
    if (!username) {
      errorEl.textContent = "Username harus diisi.";
      return;
    }
    if (!password) {
      errorEl.textContent = "Password harus diisi.";
      return;
    }
    if (!login(username, password)) {
      errorEl.textContent = "Username atau password salah.";
      return;
    }
    onLoginSuccess?.();
  });

  document.getElementById("goRegisterButton")?.addEventListener("click", () => {
    onGoRegister?.();
  });

  if (!activeUsers.length) {
    onGoRegister?.();
  }
}

/**
 * Halaman pendaftaran (registrasi) pengguna baru.
 * Pengguna baru mendaftar sendiri sebagai Kasir/Karyawan.
 * Peran Owner/Admin tetap hanya bisa dibuat lewat Setup awal atau halaman Pengguna oleh Owner.
 * callbacks:
 *  - onRegisterSuccess()  dipanggil setelah akun berhasil dibuat (kembali ke login)
 *  - onGoLogin()          dipanggil saat pengguna menekan "Sudah punya akun? Masuk"
 *  - afterRender()
 */
export function renderRegister(app, { onRegisterSuccess, onGoLogin, afterRender } = {}) {
  app.className = "login-app";

  app.innerHTML = `
    <main class="login-screen">
      <section class="login-hero">
        <span class="login-kicker">Register User Baru</span>
        <h1>Register User Baru</h1>
        <p>Isi data untuk membuat akun Karyawan.</p>
      </section>
      <section class="login-card">
        <div class="login-card-top"></div>
        <div class="brand login-brand">
          <span class="brand-mark">F</span>
          <div><strong>Register User Baru</strong><small>Buat akun Karyawan</small></div>
        </div>
        <form id="registerForm" class="form-grid">
          <label class="input-shell">
            <span>Nama Lengkap</span>
            <input id="registerName" required placeholder="Nama lengkap">
          </label>
          <label class="input-shell">
            <span>Username</span>
            <input id="registerUsername" required autocomplete="username" placeholder="Username">
          </label>
          <div class="form-grid two-up">
            <label class="input-shell">
              <span>Password</span>
              <input id="registerPassword" type="password" minlength="6" required autocomplete="new-password" placeholder="Minimal 6 karakter">
            </label>
            <label class="input-shell">
              <span>Konfirmasi</span>
              <input id="registerPasswordConfirm" type="password" minlength="6" required autocomplete="new-password" placeholder="Ulangi password">
            </label>
          </div>
          <div id="registerError" class="form-error" style="color:var(--danger);min-height:1.2em"></div>
          <button class="primary full" type="submit">[ DAFTAR ]</button>
        </form>
        <p class="form-hint login-switch">
          Sudah punya akun?
          <button type="button" id="goLoginButton" class="link-button">Login User</button>
        </p>
      </section>
    </main>
  `;

  afterRender?.();

  document.getElementById("registerForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("registerName").value.trim();
    const username = document.getElementById("registerUsername").value.trim();
    const password = document.getElementById("registerPassword").value;
    const passwordConfirm = document.getElementById("registerPasswordConfirm").value;
    const errorEl = document.getElementById("registerError");
    errorEl.textContent = "";

    if (!name) {
      errorEl.textContent = "Nama lengkap wajib diisi.";
      return;
    }
    if (!username) {
      errorEl.textContent = "Username wajib diisi.";
      return;
    }
    if (password.length < 6) {
      errorEl.textContent = "Password minimal 6 karakter.";
      return;
    }
    if (password !== passwordConfirm) {
      errorEl.textContent = "Password dan konfirmasi tidak cocok.";
      return;
    }
    if (store.data.users.some((user) => user.username.toLowerCase() === username.toLowerCase())) {
      errorEl.textContent = "Username sudah digunakan, silakan pilih username lain.";
      return;
    }

    const user = {
      id: uid("usr"),
      name,
      username,
      password,
      role: "Karyawan",
      photo: "",
      active: true
    };

    store.data.users.push(user);
    saveData();
    addActivity(`Pendaftaran akun baru: ${user.name} (${user.role})`);
    alert("Akun berhasil dibuat. Silakan masuk dengan username dan password yang baru saja dibuat.");
    onRegisterSuccess?.();
  });

  document.getElementById("goLoginButton")?.addEventListener("click", () => {
    onGoLogin?.();
  });
}
