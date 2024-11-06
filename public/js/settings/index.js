import { loadSettings, applySettings } from './load.js';
import { getSettings, defaultSettings } from './settings.js';
import { deleteToken } from '../auth/tokens.js';

const apiOverlayURL = '/api/topNavOverlay';
const apiLogoutURL = '/logout';

async function importTopNavOverlay() {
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

document.addEventListener('DOMContentLoaded', async () => {
    const userSettings = await getSettings() || defaultSettings;
    applySettings(userSettings);
    await loadSettings();
    await importTopNavOverlay();

    const settingsButton = document.getElementById('settingsButton');
    settingsButton.addEventListener('click', () => {
        settingsOverlay.style.display = 'block';
    });

    const logoutButton = document.getElementById('logoutButton');
    logoutButton.addEventListener('click', Logout);
    console.log("buttons",settingsButton,logoutButton)
});