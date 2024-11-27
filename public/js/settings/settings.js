import { openDatabase } from '../db/index.js';
import { safeFetch } from '../networkManager.js';
import { toast } from '../toastManager.js';
// Save settings
const defaultSettings = { theme: 'default', fontSize: 2 };

async function saveSettings(settings) {
    const db = await openDatabase();
    const transaction = db.transaction('settings', 'readwrite');
    const store = transaction.objectStore('settings');
    store.put({ id: 'userSettings', settings });
}
// Get settings
async function getSettings() {
    const db = await openDatabase();
    const transaction = db.transaction('settings', 'readonly');
    const store = transaction.objectStore('settings');
    const request = store.get('userSettings');
    return new Promise((resolve) => {
        request.onsuccess = (event) => {
            console.log(event.target.result,event.target.result.settings);
            resolve(event.target.result ? event.target.result.settings : defaultSettings);
        };
    });
}

async function updateSettings(newSettings) {
    // Save locally
    await saveSettings(newSettings);

    // Sync with backend (assuming you have an API endpoint)
    try {
        await safeFetch('/api/settings/', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSettings)
        });
    } catch (error) {
        if (error.isOffline) {
            toast.warning('Currently offline, local changes will not be saved');
        } else {
            toast.error('Error saving settings');
            console.error('Error saving settings:', error);
        }
    }
}

export {
    saveSettings,
    getSettings,
    updateSettings,
    defaultSettings
  };