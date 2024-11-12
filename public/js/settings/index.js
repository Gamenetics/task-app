import { loadSettingsUI, applySettings } from './load.js';
import { getSettings, defaultSettings, saveSettings } from './settings.js';
import { getToken, deleteToken } from '../auth/tokens.js';

const apiOverlayURL = '/api/topNavOverlay';
const apiLogoutURL = '/logout';

async function loadNavOverlay() {
    try {
        const response = await fetch(apiOverlayURL);
        const overlay = await response.text();
        document.getElementById('topNavContainer').innerHTML = overlay;
    } catch (error) {
        console.error('Error loading top nav overlay:', error);
    }
}

async function Logout() {
    try {
        const response = await fetch(apiLogoutURL, { method: 'POST' });
        if (response.ok) {
            await deleteToken()
            window.location.href = '/login';
        } else {
            console.error('Logout request failed:', response.status);
        }
    } catch (error) {
        console.error('Error during logout:', error);
    }
}

async function fetchSettings() {
    try {
        const token = await getToken();
        const response = await fetch('/api/fetchSettings', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });
        const userSettings = await response.json();
        return userSettings;
    } catch (error) {
        console.error('Error fetching settings:', error);
        return defaultSettings;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    const userSettings = await (navigator.onLine ? fetchSettings() : getSettings()) || defaultSettings;
    applySettings(userSettings);
    await loadSettingsUI();//Ensure that the settings UI is loaded before saving the settings to improve ux
    await loadNavOverlay();

    const settingsButton = document.getElementById('settingsButton');
    settingsButton.addEventListener('click', () => {
        settingsOverlay.style.display = 'block';
    });

    const logoutButton = document.getElementById('logoutButton');
    logoutButton.addEventListener('click', Logout);
    console.log("buttons",settingsButton,logoutButton)
    if (navigator.onLine) {
        await saveSettings(userSettings);//Save settings in the background after loading the settings UI and nav overlay
    }
});