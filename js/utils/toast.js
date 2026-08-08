/**
 * Toast Notification Manager
 */
export class ToastManager {
  static show(msg, type = 'info') {
    const c = document.getElementById('toast-container');
    if (!c) return;
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<i class="fa-solid fa-circle-info"></i> <span>${msg}</span>`;
    c.appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }
}
