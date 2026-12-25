import '../style.css';
import {
    deleteAdminUser, getAdminUsers, getToken, getUser, registerCreatorAccount, updateUserRole,
} from '../api.js';
import {
    bindClearOnInput, clearFieldErrors, escapeHtml, hideAlert,
    renderNavbar, setBusy, showAlert, showFieldErrors,
} from '../ui.js';

// ================= ROUTE GUARD =================
const token = getToken();
const currentUser = getUser();
if (!token || !currentUser) {
    window.location.replace('/login.html?reason=unauthenticated');
    throw new Error('Redirecting unauthenticated user');
}
if (currentUser.role !== 'admin') {
    window.location.replace('/login.html?reason=forbidden_admin');
    throw new Error('Redirecting non-admin user');
}

renderNavbar('admin');

const els = {
    form: document.getElementById('creator-form'),
    formAlert: document.getElementById('creator-alert'),
    submit: document.getElementById('btn-create-creator'),
    usersAlert: document.getElementById('users-alert'),
    usersStatus: document.getElementById('users-status'),
    usersList: document.getElementById('users-list'),
    refresh: document.getElementById('btn-refresh'),
};

bindClearOnInput(els.form);

let users = [];

function renderUsers() {
    if (!users.length) {
        els.usersStatus.innerHTML = '<div class="state">Belum ada pengguna terdaftar.</div>';
        els.usersList.innerHTML = '';
        return;
    }

    els.usersStatus.innerHTML = `<p class="muted small">Total ${users.length} pengguna</p>`;
    els.usersList.innerHTML = users.map((u) => `
        <li class="user-row">
            <div class="user-row-info">
                <strong>${escapeHtml(u.name)} <span class="badge badge-${escapeHtml(u.role)}">${escapeHtml(u.role)}</span></strong>
                <span class="muted small">${escapeHtml(u.email)}</span>
            </div>
            <div class="user-row-actions">
                ${u.role === 'admin'
                    ? '<span class="muted small">Role tetap</span>'
                    : `
                        <select aria-label="Role untuk ${escapeHtml(u.name)}" data-role-select="${u.id}">
                            <option value="user" ${u.role === 'user' ? 'selected' : ''}>user</option>
                            <option value="creator" ${u.role === 'creator' ? 'selected' : ''}>creator</option>
                        </select>
                        <button type="button" class="btn btn-outline btn-sm" data-save-role="${u.id}">Simpan</button>
                        <button type="button" class="btn btn-danger btn-sm" data-delete-user="${u.id}">Hapus</button>
                    `}
            </div>
        </li>
    `).join('');
}

async function loadUsers() {
    els.usersStatus.innerHTML = '<p class="muted small">Memuat daftar pengguna...</p>';
    els.usersList.innerHTML = '';
    try {
        const { data } = await getAdminUsers();
        users = data.data || [];
        renderUsers();
    } catch (err) {
        if (err.status === 401) return;
        if (err.status === 403) {
            window.location.replace('/login.html?reason=forbidden_admin');
            return;
        }
        els.usersStatus.innerHTML = `
            <div class="state state-error">
                <p><strong>Gagal memuat daftar pengguna.</strong></p>
                <p>${escapeHtml(err.message)}</p>
            </div>`;
    }
}

els.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(els.form);
    hideAlert(els.formAlert);
    setBusy(els.submit, true, 'Mendaftarkan...');

    try {
        const { data } = await registerCreatorAccount({
            name: els.form.elements.name.value.trim(),
            email: els.form.elements.email.value.trim(),
            password: els.form.elements.password.value,
        });
        els.form.reset();
        showAlert(els.formAlert, 'success', `Akun creator "${data.user.name}" (${data.user.email}) berhasil didaftarkan.`);
        await loadUsers();
    } catch (err) {
        if (err.status === 401) return;
        if (err.status === 422) {
            showFieldErrors(els.form, err.errors);
        } else {
            showAlert(els.formAlert, 'error', err.message);
        }
    } finally {
        setBusy(els.submit, false, 'Daftarkan Creator');
    }
});

els.usersList.addEventListener('click', async (e) => {
    const saveBtn = e.target.closest('[data-save-role]');
    if (saveBtn) {
        const id = Number(saveBtn.dataset.saveRole);
        const select = els.usersList.querySelector(`[data-role-select="${id}"]`);
        const newRole = select?.value;
        if (!newRole) return;

        hideAlert(els.usersAlert);
        setBusy(saveBtn, true, 'Menyimpan...');
        try {
            const { data } = await updateUserRole(id, newRole);
            showAlert(els.usersAlert, 'success', `Role "${data.user.name}" berhasil diubah menjadi ${data.user.role}.`);
            await loadUsers();
        } catch (err) {
            if (err.status === 401) return;
            showAlert(els.usersAlert, 'error', err.message);
            setBusy(saveBtn, false, 'Simpan');
        }
        return;
    }

    const deleteBtn = e.target.closest('[data-delete-user]');
    if (!deleteBtn) return;

    const id = Number(deleteBtn.dataset.deleteUser);
    const target = users.find((u) => u.id === id);
    if (!confirm(`Hapus akun "${target?.name ?? id}" (${target?.role ?? ''})?\nTindakan ini tidak dapat dibatalkan.`)) return;

    hideAlert(els.usersAlert);
    setBusy(deleteBtn, true, 'Menghapus...');
    try {
        await deleteAdminUser(id);
        showAlert(els.usersAlert, 'success', `Akun "${target?.name ?? id}" berhasil dihapus.`);
        await loadUsers();
    } catch (err) {
        if (err.status === 401) return;
        showAlert(els.usersAlert, 'error', err.message);
        setBusy(deleteBtn, false, 'Hapus');
    }
});

els.refresh.addEventListener('click', loadUsers);

loadUsers();
