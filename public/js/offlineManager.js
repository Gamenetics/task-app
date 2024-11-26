// Register service worker
import { toast } from './toastManager.js';
if ('serviceWorker' in navigator) {
    return;
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/serviceworker.js')
            .then(registration => {
                console.log('ServiceWorker registration successful');
                registration.addEventListener('activate', () => {
                    toast.info('App is ready for offline use');
                  });
            })
            .catch(err => {
                console.log('ServiceWorker registration failed: ', err);
            });
    });
}

// Handle offline/online events
window.addEventListener('online', () => {
    document.body.classList.remove('offline');
    console.log('online')
    syncOfflineData();
});

window.addEventListener('offline', () => {
    document.body.classList.add('offline');
    console.log('offline')
});

// Function to sync data when coming back online
async function syncOfflineData() {
    if (!navigator.onLine) return;
    return console.log('Syncing offline data...TEST (not works)');
    try {
        const offlineData = await getOfflineData();
        if (offlineData && offlineData.length > 0) {
            // Sync each offline action
            for (const item of offlineData) {
                await syncItem(item);
            }
            // Clear offline storage after successful sync
            await clearOfflineData();
        }
    } catch (error) {
        console.error('Error syncing offline data:', error);
    }
}

