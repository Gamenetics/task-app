// Save settings
const defaultSettings = { theme: 'default', volume: 75, fontSize: 16 };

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
    await fetch('/api/settingsaaa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings)
    });
}

export {
    saveSettings,
    getSettings,
    updateSettings,
    defaultSettings
  };
// theme.js
/** function loadUserTheme() {
    const userTheme = localStorage.getItem('userTheme') || 'default';
    document.documentElement.setAttribute('data-theme', userTheme);
    document.getElementById('themeSelect').value = userTheme; // Set current theme in the dropdown
}

window.onload = loadUserTheme;
// Change theme based on selection
themeSelect.addEventListener('change', () => {
    const newTheme = themeSelect.value;
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('userTheme', newTheme);
});
const themeSelect = document.getElementById('themeSelect');
*/