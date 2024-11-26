import { toast } from './toastManager.js';
// Register service worker
async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    
    try {
        const registration = await navigator.serviceWorker.register('/serviceworker.js');
        console.log('ServiceWorker registration successful');
        registration.addEventListener('activate', () => {
            toast.info('App is ready for offline use');
        });
        return registration;
    } catch (err) {
        console.error('ServiceWorker registration failed:', err);
        throw err;
    }
}
function initNetworkListeners() {
    window.addEventListener('online', () => {
        toast.success('Connection restored! You are online.');
    });
    window.addEventListener('offline', () => {
        toast.warning('Connection lost. You are offline.');
    });
}

// Global fetch wrapper
export async function safeFetch(url, options) {
    try {
        const response = await fetch(url, options);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return response;
    } catch (error) {
        if (error instanceof TypeError && error.message === 'Failed to fetch') {
            console.log('Network error:', error);
            const networkError = new Error('Network connectivity error');
            networkError.isOffline = true;
            throw networkError;
        }
        console.error('Fetch failed:', error);
        throw error;
    }
}

window.addEventListener('load', async () => {
    try {
        initNetworkListeners();
        await registerServiceWorker();
    } catch (error) {
        console.error('Initialization failed:', error);
    }
});