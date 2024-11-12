import { openDatabase } from '../db/index.js';
// Save settings
const defaultSettings = { theme: 'default', fontSize: 16 };

async function saveSettings(settings) {
    const db = await openDatabase();
    const transaction = db.transaction('settings', 'readwrite');
    const store = transaction.objectStore('settings');
    console.log("Saving setting:", settings)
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
            resolve(event.target.result ? event.target.result.settings : defaultSettings);
        };
    });
}

async function updateSettings(newSettings) {
    // Save locally
    console.log("Updating setting via", newSettings)
    await saveSettings(newSettings);

    // Sync with backend (assuming you have an API endpoint)
    
    try {
        await fetch('/api/updateSettings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSettings)
        });
    } catch (error) {
        console.error('Error during font size change:', error);
    }
}

export {
    saveSettings,
    getSettings,
    updateSettings,
    defaultSettings
  };