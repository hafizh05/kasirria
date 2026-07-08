// Login template untuk UI alternative
// Saat ini, features/auth.js yang digunakan untuk login

export function loginTemplate() {
  return `
    <div class="login-container">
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
              <input id="loginUsername" type="text" autocomplete="username" required placeholder="Masukkan username">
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
    </div>
  `;
}
