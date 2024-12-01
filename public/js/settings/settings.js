import { openDatabase } from '../db/index.js';
import { safeFetch } from '../utils.js';
import { toast } from '../toastManager.js';

// Default application settings
const defaultSettings = { theme: 'default', fontSize: 2 };

/**
 * Saves user settings to IndexedDB
 * @param {Object} settings - User settings to save
 */
async function saveSettings(settings) {
    const db = await openDatabase();
    const transaction = db.transaction('settings', 'readwrite');
    const store = transaction.objectStore('settings');
    store.put({ id: 'userSettings', settings });
}

/**
 * Retrieves user settings from IndexedDB
 * @returns {Promise<Object>} Settings object or default settings if none found
 */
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

/**
 * Updates settings both locally and on backend
 * Handles offline scenarios with appropriate notifications
 * @param {Object} newSettings - New settings to apply
 */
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
            toast.error('Failed to save settings');
            console.error('Error saving settings:', error);
        }
    }
}

// Export settings management functions
export {
    saveSettings,
    getSettings,
    updateSettings,
    defaultSettings
  };