import { toast } from './toastManager.js';

const SW_VERSION = '1.5.0';

export async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    
    try {
        const registration = await navigator.serviceWorker.register(
            `/serviceworker.js?v=${SW_VERSION}`,
            { updateViaCache: 'none' }
        );

        // Check for existing waiting worker
        if (registration.waiting) {
            toast.info('A new version is available! Close all tabs and reopen.', -1);
        }

        // Listen for new service worker installation
        registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    toast.info('A new version is available! Close all tabs and reopen.', -1);//-1 means infinite
                }
            });
        });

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

// Initialise network handlers and service worker on page load
window.addEventListener('load', async () => {
    try {
        initNetworkListeners();
        await registerServiceWorker();
    } catch (error) {
        console.error('Initialisation failed:', error);
    }
});