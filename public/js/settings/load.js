import { getSettings, updateSettings } from './settings.js';
import { initializePasswordChange } from './changePassword.js';
import { initializeSecurityQuestion } from './securityQuestion.js';
import { safeFetch } from '../networkManager.js';
import { toast } from '../toastManager.js';

const fontSizeLabels = ['Very Small', 'Small', 'Normal', 'Large', 'Very Large'];
const fontSizeValues = [10, 13, 16, 19, 21];

function applySettings(settings) {
    const newTheme = settings.theme;
    if (newTheme === "default") document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', newTheme);
    document.documentElement.style.setProperty('--font-size', fontSizeValues[settings.fontSize]);
    // Remove the direct body style manipulation
}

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

async function loadSettingsUI(userSettings) {
    const usernameDisplay = document.getElementById('usernameDisplay');
    try {
        const response = await safeFetch('/templates/settings');
        const data = await response.text()
        document.getElementById('settingsContainer').innerHTML = data;

        const settingsOverlay = document.getElementById('settingsOverlay');
        const closeButton = document.getElementById('closeButton');
        const themeSelect = document.getElementById('themeSelect');
        const fontSizeSlider = document.getElementById('font-size-slider');
        const fontSizeValue = document.getElementById('font-size-value');

        // Initialize theme and font size
        themeSelect.value = userSettings.theme;
        fontSizeSlider.value = userSettings.fontSize;
        fontSizeValue.textContent = fontSizeLabels[userSettings.fontSize];

        // Initialize event handlers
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
        
        // Initialize password change and security question functionality
        initializePasswordChange();
        initializeSecurityQuestion();

        // Close overlay when clicking outside
        settingsOverlay.addEventListener('click', (event) => {
            if (event.target === settingsOverlay) {
                settingsOverlay.style.display = 'none';
            }
        });

        // Initialize username
        const responseUser = await safeFetch('/api/username');
        const userNameData = await responseUser.json();
        usernameDisplay.textContent = userNameData.username;
    } catch (error) {
        usernameDisplay.textContent = 'Offline';
        console.error("Error loading settings:", error);
        throw new Error(error);
    }
}

export {
    loadSettingsUI,
    applySettings
};
