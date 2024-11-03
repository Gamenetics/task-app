import { applySettings, loadSettings } from './load';
import { saveSettings, getSettings, updateSettings } from './edit';

export default {
    saveSettings,
    getSettings,
    updateSettings,
    applySettings,
    loadSettings
  };
window.onload = async () => {
    console.log("onload doing!")
    const settings = await getSettings();
    if (settings) {
        console.log("settings found:", settings)
        applySettings(settings);
    } else {
        console.log("setting default ong")
        // Load default settings if none are found
        applySettings(defaultSettings);
    }
    loadSettings()
  };
/**document.addEventListener('DOMContentLoaded', async () => {
    const settings = await getSettings();
    //console.log("onload, settings found:", settings)
    if (settings) {
        applySettings(settings);
    } else {
        console.log("setting default ong")
        // Load default settings if none are found
        applySettings(defaultSettings);
    }
    loadSettings()
}); */

fetch('/api/topNavOverlay')
    .then(response => response.text())
    .then(data => {
        document.getElementById('topNavContainer').innerHTML = data;

        // Open and close settings overlay

        const settingsButton = document.getElementById('settingsButtom');

        settingsButton.addEventListener('click', () => {
            settingsOverlay.style.display = 'block';
        });

        document.getElementById('logoutButton').addEventListener('click', function () {
            // Remove session data locally
            //localStorage.removeItem('sessionToken');

            // Notify the user of local logout
            //alert('You have been logged out locally.');
            // Attempt to send logout request to the server
            fetch('/logout', {
                method: 'POST'
            })
            .then(response => {
                if (response.ok) {
                    // Delete token from IndexedDB
                    deleteToken().then(() => {
                        // Redirect to login page after deleting the token
                        window.location.href = '/login';
                    });
                } else {
                    console.error('Logout request failed:', response.status);
                }
            })
            .catch(error => {
                console.error("Error during logout: ", error);
            });
        });
    });

    