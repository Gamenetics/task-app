import { loadSettings, applySettings } from './load.js';
import { getSettings, defaultSettings } from './settings.js';
import { deleteToken } from '../auth/tokens.js';
document.addEventListener('DOMContentLoaded', async () => {
    console.log("onload doing!")
    const settings = await getSettings() || defaultSettings;
    console.log("settings found:", settings)
    applySettings(settings);
    loadSettings()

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
                // Notify the user of local logout
                //alert('You have been logged out locally.');
                // Attempt to send logout request to the server
                fetch('/logout', {
                    method: 'POST'
                })
                    .then(response => {
                        console.log("logging out")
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
});