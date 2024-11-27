class ToastManager {
    constructor() {
        this.container = document.createElement('div');
        this.container.className = 'toastContainer'; 
        document.body.appendChild(this.container);
    }

    show(message, type = 'info', duration = 4000) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'polite');
        
        const messageSpan = document.createElement('span');
        messageSpan.textContent = message;
        toast.appendChild(messageSpan);

        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '&times;';
        closeBtn.className = 'toast-close';
        closeBtn.onclick = () => this.removeToast(toast);
        toast.appendChild(closeBtn);

        this.container.appendChild(toast);

        // Auto remove after duration
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease-in-out forwards';
            setTimeout(() => this.removeToast(toast), 300);
        }, duration);
    }

    removeToast(toast) {
        if (toast && toast.parentElement) {
            toast.parentElement.removeChild(toast);
        }
    }

    success(message, duration) {
        this.show(message, 'success', duration);
    }

    error(message, duration) {
        this.show(message, 'error', duration);
    }

    warning(message, duration) {
        this.show(message, 'warning', duration);
    }

    info(message, duration) {
        this.show(message, 'info', duration);
    }
}

navigator.serviceWorker.addEventListener('message', event => {
    if (event.data.type === 'serviceWorkerReady') {
        toast.info(event.data.message);
    }
});

export const toast = new ToastManager();