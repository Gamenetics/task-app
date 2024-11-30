// Manages creation and display of toast notifications
class ToastManager {
    constructor() {
        // Create and append toast container to document body
        this.container = document.createElement('div');
        this.container.className = 'toastContainer'; 
        document.body.appendChild(this.container);
    }

    show(message, type = 'info', duration = 4000) {
        // Create toast element with accessibility attributes
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'polite');
        
        // Add message content
        const messageSpan = document.createElement('span');
        messageSpan.textContent = message;
        toast.appendChild(messageSpan);

        // Add close button
        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '&times;';
        closeBtn.className = 'toast-close';
        closeBtn.onclick = () => this.removeToast(toast);
        toast.appendChild(closeBtn);

        this.container.appendChild(toast);

        // Remove toast after duration with fade animation
        if (duration !== -1) {//If duration is -1, the toast will not auto-close
            setTimeout(() => {
                toast.style.animation = 'fadeOut 0.3s ease-in-out forwards';
                setTimeout(() => this.removeToast(toast), 300);
            }, duration);
        }
    }

    // Helper method to safely remove toast from DOM
    removeToast(toast) {
        if (toast && toast.parentElement) {
            toast.parentElement.removeChild(toast);
        }
    }

    // Convenience methods for different toast types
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

// Listen for service worker initialization
navigator.serviceWorker.addEventListener('message', event => {
    console.log(event.data.type);
    if (event.data.type === 'serviceWorkerReady') {
        toast.info(event.data.message);
    }
});
export const toast = new ToastManager();