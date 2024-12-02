import { loadSettingsUI, applySettings } from './load.js';
import { getSettings, defaultSettings, saveSettings } from './settings.js';
import { getToken, deleteToken } from '../auth/tokens.js';
import { safeFetch } from '../utils.js';
import { openDatabase } from '../db/index.js';
import { toast } from '../toastManager.js';

//Update theme asap
const userSettings = await fetchSettings() || await getSettings() || defaultSettings;
applySettings(userSettings);

const apiOverlayURL = '/templates/topNav';
const apiLogoutURL = '/api/logout';

/**
 * Loads the navigation overlay
 */
async function loadNavOverlay() {
    try {
        const response = await safeFetch(apiOverlayURL);
        const overlay = await response.text();
        document.getElementById('topNavContainer').innerHTML = overlay;
    } catch (error) {
        console.error('Error loading top nav overlay:', error);
    }
}

/**
 * Logs out the user and clears local data
 */
async function logout() {
    try {
        // Clear token
        await deleteToken();
        // Clear all IndexedDB stores
        const db = await openDatabase();
        const stores = ['userData', 'tasksData'];//offlineChanges
        const transaction = db.transaction(stores, 'readwrite'); // Start a transaction for both stores

        stores.forEach(store => {
            const objectStore = transaction.objectStore(store);
            objectStore.clear(); // Clear all entries in the store
        });
        await safeFetch(apiLogoutURL, { method: 'POST' });

        // Wait for the transaction to complete and return the result
        await transaction.complete;
        window.location.href = '/login?logout';
    } catch (error) {
        if (!error.isOffline) {
            console.error('Error during logout:', error);
        }
        window.location.href = '/login?logout';
    }
}

/**
 * Fetches settings from the backend
 * @returns {Promise<Object>} Settings object or null if an error occurs
 */
async function fetchSettings() {
    try {
        const response = await safeFetch('/api/settings/');
        return await response.json();;
    } catch (error) {
        if (error.isOffline) {
            return toast.warning('You are offline');
        } else {
            console.error('Error:', error);
            return null;
        }
    }
}

/**
 * Applies initial settings on page load
 */
export async function initialiseUI() {
    if (!userSettings) userSettings = await getSettings() || defaultSettings;//Fallback
    try {
        await loadNavOverlay();
        await loadSettingsUI(userSettings);//Ensure that the settings UI is loaded before saving the settings to improve ux
        const settingsOverlay = document.getElementById('settingsOverlay');
        // Event listener for settings dropdown
        document.getElementById('settings_dropdown').addEventListener('click', async (event) => {
            if (event.target.id === 'settingsButton') {
                const submitButton = event.target;
                try {
                    submitButton.disabled = true;
                    await safeFetch('/api/ping');
                }
                catch (error) {
                    if (error.isOffline) {
                        return toast.error('Cannot change settings while offline');
                    } else console.log(error)
                } finally {
                    submitButton.disabled = false;
                }
                settingsOverlay.style.display = 'block';
            } else if (event.target.id === 'logoutButton') {
                logout();
            }
        });
        await saveSettings(userSettings);//Save settings in the background after loading the settings UI and nav overlay
    }
    catch (error) {
        if (error.isOffline) {
            return toast.error('Cannot change settings while offline');
        } else console.log(error)
    };
}

// Initialise ui when page is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialiseUI);
} else {
    initialiseUI();
}