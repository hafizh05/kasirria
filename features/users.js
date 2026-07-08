import { store, saveData, addActivity } from "../core/store.js";
import { escapeHtml, uid } from "../core/helpers.js";

export function usersView() {
  return `
    <div class="grid-two">
      <section class="panel">
        <div class="panel-head"><h2>Tambah Pengguna</h2></div>
        <p class="feature-help">Buat akun Owner, Admin, Kasir, atau Karyawan untuk Kasirria.</p>
        <form id="userForm" class="form-grid">
          <label>Nama<input name="name" required placeholder="Contoh: Siti"></label>
          <label>Username<input name="username" required placeholder="Contoh: kasir1"></label>
          <label>Akses<select name="role"><option value="Karyawan">Karyawan</option><option value="Kasir">Kasir</option><option value="Admin">Admin</option><option value="Owner">Owner</option></select></label>
          <label>Password<input name="password" type="password" minlength="6" required placeholder="Minimal 6 karakter"></label>
          <label>Ulangi password<input name="passwordConfirm" type="password" minlength="6" required placeholder="Ulangi password"></label>
          <button class="primary full" type="submit">Simpan Pengguna</button>
        </form>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>Daftar Pengguna</h2></div>
        <div class="list">
          ${store.data.users.map((user) => `
            <div class="list-item">
              <div>
                <strong>${escapeHtml(user.name)}</strong>
                <small>${escapeHtml(user.role)} | ${escapeHtml(user.username)} | ${user.active === false ? "Nonaktif" : "Aktif"}</small>
              </div>
              <div class="row-actions">
                <button data-edit-user="${user.id}">Edit</button>
                <button data-reset-password="${user.id}">Reset Password</button>
                <button data-toggle-user="${user.id}" class="${user.active === false ? "primary" : "secondary"}">${user.active === false ? "Aktifkan" : "Nonaktifkan"}</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    </div>
    <div id="editUserModal" class="modal" style="display:none">
      <div class="modal-content">
        <div class="modal-head">
          <h2>Edit Pengguna</h2>
          <button class="close" data-close-edit>×</button>
        </div>
        <form id="editUserForm" class="form-grid">
          <input type="hidden" name="userId" value="">
          <label>Nama Lengkap<input name="editName" required placeholder="Contoh: Siti"></label>
          <label>Username<input name="editUsername" required placeholder="Contoh: kasir1"></label>
          <label>Password<input name="editPassword" type="password" minlength="6" placeholder="Kosongkan jika tidak ingin mengubah"></label>
          <label>Konfirmasi Password<input name="editPasswordConfirm" type="password" minlength="6" placeholder="Kosongkan jika tidak ingin mengubah"></label>
          <div id="editUserError" class="form-error" style="color:var(--danger);min-height:1.2em"></div>
          <div style="display:flex;gap:0.5em">
            <button class="primary" type="submit">Simpan</button>
            <button class="secondary" type="button" data-close-edit>Batal</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function bindUsers(render) {
  // Add User Form
  document.getElementById("userForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const username = String(form.get("username")).trim();
    const role = String(form.get("role"));
    const password = String(form.get("password")).trim();
    const passwordConfirm = String(form.get("passwordConfirm")).trim();

    if (!name || !username || password.length < 6) return alert("Nama, username, dan password minimal 6 karakter wajib diisi.");
    if (password !== passwordConfirm) return alert("Password dan konfirmasi tidak cocok.");
    if (store.data.users.some((user) => user.username === username)) return alert("Username sudah digunakan.");

    const user = {
      id: uid("usr"),
      name,
      username,
      password,
      role,
      photo: "",
      active: true
    };

    store.data.users.push(user);
    saveData();
    addActivity(`Tambah pengguna ${user.name}`);
    render("users");
  });

  // Edit User Buttons
  document.querySelectorAll("[data-edit-user]").forEach((button) => {
    button.addEventListener("click", () => {
      const userId = button.dataset.editUser;
      const user = store.data.users.find((row) => row.id === userId);
      if (!user) return;

      const modal = document.getElementById("editUserModal");
      const form = document.getElementById("editUserForm");
      
      form.querySelector("[name='userId']").value = userId;
      form.querySelector("[name='editName']").value = user.name;
      form.querySelector("[name='editUsername']").value = user.username;
      form.querySelector("[name='editPassword']").value = "";
      form.querySelector("[name='editPasswordConfirm']").value = "";
      form.querySelector("#editUserError").textContent = "";
      
      modal.style.display = "flex";
    });
  });

  // Close Edit Modal
  document.querySelectorAll("[data-close-edit]").forEach((button) => {
    button.addEventListener("click", () => {
      document.getElementById("editUserModal").style.display = "none";
    });
  });

  // Edit User Form Submit
  document.getElementById("editUserForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const userId = form.get("userId");
    const name = String(form.get("editName")).trim();
    const username = String(form.get("editUsername")).trim();
    const password = String(form.get("editPassword")).trim();
    const passwordConfirm = String(form.get("editPasswordConfirm")).trim();
    const errorEl = document.querySelector("#editUserError");
    
    errorEl.textContent = "";

    const user = store.data.users.find((row) => row.id === userId);
    if (!user) {
      errorEl.textContent = "Pengguna tidak ditemukan.";
      return;
    }

    // Validate name
    if (!name) {
      errorEl.textContent = "Nama lengkap harus diisi.";
      return;
    }

    // Validate username
    if (!username) {
      errorEl.textContent = "Username harus diisi.";
      return;
    }

    // Check if username is unique (excluding current user)
    if (username !== user.username && store.data.users.some((u) => u.username === username)) {
      errorEl.textContent = "Username sudah digunakan.";
      return;
    }

    // If password is provided, validate it
    if (password || passwordConfirm) {
      if (!password || !passwordConfirm) {
        errorEl.textContent = "Jika mengubah password, kedua field harus diisi.";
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
    }

    // Update user data
    user.name = name;
    const usernameChanged = user.username !== username;
    const passwordChanged = password && user.password !== password;
    
    user.username = username;
    if (password) user.password = password;

    // Save changes
    saveData();

    // Update session if the logged-in user was edited
    if (store.currentUser && store.currentUser.id === userId) {
      store.currentUser.name = name;
      if (usernameChanged || passwordChanged) {
        // Update session with new data
        sessionStorage.setItem("kasirria-current-user", JSON.stringify(store.currentUser));
      }
    }

    addActivity(`Edit pengguna ${user.name}`);

    // Close modal and refresh
    document.getElementById("editUserModal").style.display = "none";
    render("users");
    alert("Data pengguna berhasil diperbarui.");
  });

  // Toggle User Active Status
  document.querySelectorAll("[data-toggle-user]").forEach((button) => {
    button.addEventListener("click", () => {
      const user = store.data.users.find((row) => row.id === button.dataset.toggleUser);
      if (!user) return;
      if (user.id === store.currentUser?.id) return alert("Pengguna yang sedang login tidak bisa dinonaktifkan.");
      user.active = user.active === false;
      saveData();
      render("users");
    });
  });

  // Reset Password
  document.querySelectorAll("[data-reset-password]").forEach((button) => {
    button.addEventListener("click", () => {
      const user = store.data.users.find((row) => row.id === button.dataset.resetPassword);
      if (!user) return;
      const password = prompt(`Password baru untuk ${user.name}`, "");
      if (!password || password.length < 6) return alert("Password minimal 6 karakter.");
      user.password = password;
      saveData();
      addActivity(`Reset password ${user.name}`);
      render("users");
    });
  });
}
