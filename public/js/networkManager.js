import { toast } from './toastManager.js';

// Version identifier for service worker cache control
const SW_VERSION = '1.0.0';

// Sets up service worker for offline functionality
async function registerServiceWorker() {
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

// Parses JSON response if its JSON
function parseResponse(response) {
    try {
        return response.json();
    } catch {
        return { feedback: 'Network response was not ok' };
    }
}

// Enhanced fetch with offline detection and error handling
export async function safeFetch(url, options) {
    try {
        // Attempt the fetch operation
        const response = await fetch(url, options);
        if (!response.ok) {
            //Attempt to return a response
            const errorData = await parseResponse(response);
            const error = new Error(errorData.feedback || 'Request failed');
            error.feedback = errorData.feedback;
            throw error;
        }
        return response;
    } catch (error) {
        // Special handling for network connectivity errors
        if (error instanceof TypeError && error.message === 'Failed to fetch') {
            const networkError = new Error('Network connectivity error');
            networkError.isOffline = true;
            throw networkError;
        }
        throw error;
    }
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