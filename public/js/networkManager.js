import { toast } from './toastManager.js';

const SW_VERSION = '1.0.0';

// Make registration function available for external use
export async function registerServiceWorker() {
    // Skip if browser doesn't support service workers
    if (!('serviceWorker' in navigator)) return;
    
    try {
        // Register service worker with version and cache settings
        const registration = await navigator.serviceWorker.register(
            `/serviceworker.js?v=${SW_VERSION}`,
            { updateViaCache: 'none' }
        );
        console.log('ServiceWorker registration successful');
        return registration;
    } catch (error) {
        console.error('ServiceWorker registration failed:', error);
        throw error;
    }
}

// Sets up handlers for online/offline status changes
function initNetworkListeners() {
    window.addEventListener('online', () => {
        toast.success('Connection restored! You are online.');
    });
    window.addEventListener('offline', () => {
        toast.warning('Connection lost. You are offline.');
    });
}

// Initialize network handlers and service worker on page load
window.addEventListener('load', async () => {
    try {
        initNetworkListeners();
        await registerServiceWorker();
    } catch (error) {
        console.error('Initialization failed:', error);
    }
});