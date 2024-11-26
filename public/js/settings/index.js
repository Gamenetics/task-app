import { loadSettingsUI, applySettings } from './load.js';
import { getSettings, defaultSettings, saveSettings } from './settings.js';
import { getToken, deleteToken } from '../auth/tokens.js';
import { openDatabase } from '../db/index.js';

const apiOverlayURL = '/templates/topNav';
const apiLogoutURL = '/api/logout';

async function loadNavOverlay() {
    try {
        const response = await fetch(apiOverlayURL);
        const overlay = await response.text();
        document.getElementById('topNavContainer').innerHTML = overlay;
    } catch (error) {
        console.error('Error loading top nav overlay:', error);
    }
}

async function logout() {
    try {
        // Clear token
        await deleteToken();
        
        // Clear all IndexedDB stores
        const db = await openDatabase();
        const stores = ['userData', 'tasks'];//offlineChanges
        const tx = db.transaction(stores, 'readwrite');
        
        await Promise.all(stores.map(store => 
            new Promise((resolve, reject) => {
                const request = tx.objectStore(store).clear();
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            })
        ));

        // Redirect to login
        window.location.href = '/login?logout';
    } catch (error) {
        console.error('Error during logout:', error);
        window.location.href = '/login?logout';
    }
}

async function fetchSettings() {
    try {
        const response = await fetch('/api/settings');
        const userSettings = await response.json();
        if (userSettings.offline) throw new Error('Offline mode');
        return userSettings;
    } catch (error) {
        console.error('Error fetching settings (offline?):', error);
        return null;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    const userSettings = await fetchSettings() || await getSettings() || defaultSettings;
    applySettings(userSettings);
    await loadSettingsUI(userSettings);//Ensure that the settings UI is loaded before saving the settings to improve ux
    await loadNavOverlay();

    const settingsOverlay = document.getElementById('settingsOverlay');
    document.addEventListener('click', (event) => {
        if (event.target.id === 'settingsButton') {
            settingsOverlay.style.display = 'block';
        } else if (event.target.id === 'logoutButton') {
            logout();
        }
    });
    await saveSettings(userSettings);//Save settings in the background after loading the settings UI and nav overlay
});