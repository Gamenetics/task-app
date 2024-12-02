// Manages creation and display of toast notifications
class ToastManager {
    constructor() {
        // Create and append toast container to document body
        this.container = document.createElement('div');
        this.container.classList.add('toastContainer'); 
        document.body.appendChild(this.container);
    }

    show(message, type = 'info', duration = 4000) {
        // Create toast element with accessibility attributes
        const toast = document.createElement('div');
        toast.classList.add(`toast`, type);
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'polite');
        
        // Add message content
        const messageSpan = document.createElement('span');
        messageSpan.textContent = message;
        toast.appendChild(messageSpan);

        // Add update button for update toasts
        if (type === 'update') {
            const updateBtn = document.createElement('button');
            updateBtn.textContent = 'Update';
            updateBtn.classList.add('toast-update');
            updateBtn.onclick = async () => {
                const registration = await navigator.serviceWorker.getRegistration();
                if (registration && registration.waiting) {
                    registration.waiting.postMessage({ type: 'FORCEUPDATE' });
                    
                    // Wait for successful service worker change
                    navigator.serviceWorker.addEventListener('controllerchange', () => {
                        window.location.reload();
                    }, { once: true });
                }
            };
            toast.appendChild(updateBtn);
        }

        // Add close button
        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '&times;';
        closeBtn.classList.add('toast-close');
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

    update() {
        this.show("A new version is available!", 'update', -1);//-1 means infinite
    }
}

export const toast = new ToastManager();