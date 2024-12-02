import { getSettings, updateSettings } from './settings.js';
import { initialisePasswordChange } from './changePassword.js';
import { initialiseSecurityQuestion } from './securityQuestion.js';
import { safeFetch } from '../utils.js';
import { toast } from '../toastManager.js';

const fontSizeLabels = ['Very Small', 'Small', 'Normal', 'Large', 'Very Large'];
const fontSizeValues = [10, 13, 16, 19, 21];

/**
 * Applies the settings to the document
 * @param {Object} settings - User settings to apply
 */
function applySettings(settings) {
    const newTheme = settings.theme;
    if (newTheme === "default") document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', newTheme);
    document.documentElement.style.setProperty('--font-size', fontSizeValues[settings.fontSize]);
    // Remove the direct body style manipulation
}

/**
 * Handles changes to settings
 * @param {string} type - Type of setting to change
 * @param {any} value - New value for the setting
 */
async function handleSettingChange(type, value) {
    try {
        const userSettings = await getSettings();
        userSettings[type] = value;
        applySettings(userSettings);
        await updateSettings(userSettings);
    } catch (error) {
        console.error("Error updating setting:", error);
    }
}

/**
 * Loads the settings UI and initialises event handlers
 * @param {Object} userSettings - User settings to initialise the UI with
 */
async function loadSettingsUI(userSettings) {
    try {
        const response = await safeFetch('/templates/settings');
        const data = await response.text()
        document.getElementById('settingsContainer').innerHTML = data;

        const settingsOverlay = document.getElementById('settingsOverlay');
        const closeButton = document.getElementById('closeButton');
        const themeSelect = document.getElementById('themeSelect');
        const fontSizeSlider = document.getElementById('font-size-slider');
        const fontSizeValue = document.getElementById('font-size-value');
        const usernameDisplay = document.getElementById('usernameDisplay');

        // Initialise theme and font size
        themeSelect.value = userSettings.theme;
        fontSizeSlider.value = userSettings.fontSize;
        fontSizeValue.textContent = fontSizeLabels[userSettings.fontSize];

        // Initialise event handlers
        closeButton.addEventListener('click', () => {
            settingsOverlay.style.display = 'none';
        });

        fontSizeSlider.addEventListener('input', (event) => {
            const fontSize = event.target.value;
            fontSizeValue.textContent = fontSizeLabels[fontSize];
            // Remove the direct body style manipulation
        });

        fontSizeSlider.addEventListener('change', (event) => {
            const fontSize = event.target.value;
            handleSettingChange('fontSize', fontSize)
        });

        themeSelect.addEventListener('change', () => {
            const newTheme = themeSelect.value;
            handleSettingChange('theme', newTheme)
        });
        
        // Initialise password change and security question functionality
        initialisePasswordChange();
        initialiseSecurityQuestion();

        // Close overlay when clicking outside
        settingsOverlay.addEventListener('click', (event) => {
            if (event.target === settingsOverlay) {
                settingsOverlay.style.display = 'none';
            }
        });

        // Initialise username
        const responseUser = await safeFetch('/api/username');
        const userNameData = await responseUser.json();
        usernameDisplay.textContent = userNameData.username || 'Offline';
    } catch (error) {
        if (!error.isOffline) console.error("Error loading settings:", error);
    }
}

export {
    loadSettingsUI,
    applySettings
};
