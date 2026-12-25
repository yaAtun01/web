import '../style.css';
import { register } from '../api.js';
import {
    bindClearOnInput, clearFieldErrors, hideAlert, renderNavbar,
    setBusy, showAlert, showFieldErrors,
} from '../ui.js';

renderNavbar('register');

const form = document.getElementById('register-form');
const btn = document.getElementById('btn-register');
const alertEl = document.getElementById('register-alert');

bindClearOnInput(form);

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(form);
    hideAlert(alertEl);
    setBusy(btn, true, 'Mendaftarkan...');

    try {
        await register({
            name: form.elements.name.value.trim(),
            email: form.elements.email.value.trim(),
            password: form.elements.password.value,
        });
        window.location.href = '/login.html?reason=registered';
    } catch (err) {
        if (err.status === 422) {
            showFieldErrors(form, err.errors);
        } else {
            showAlert(alertEl, 'error', err.message);
        }
    } finally {
        setBusy(btn, false, 'Daftar');
    }
});
