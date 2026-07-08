// Register template untuk UI alternative
// Saat ini, features/auth.js yang digunakan untuk register

export function registerTemplate() {
  return `
    <div class="register-container">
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
              <input id="registerName" type="text" required placeholder="Nama lengkap">
            </label>
            <label class="input-shell">
              <span>Username</span>
              <input id="registerUsername" type="text" autocomplete="username" required placeholder="Username">
            </label>
            <div class="form-grid two-up">
              <label class="input-shell">
                <span>Password</span>
                <input id="registerPassword" type="password" minlength="6" autocomplete="new-password" required placeholder="Minimal 6 karakter">
              </label>
              <label class="input-shell">
                <span>Konfirmasi</span>
                <input id="registerPasswordConfirm" type="password" minlength="6" autocomplete="new-password" required placeholder="Ulangi password">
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
    </div>
  `;
}
