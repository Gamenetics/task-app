
// Save settings
const defaultSettings = { theme: 'default', volume: 75, fontSize: 16 };

document.addEventListener('DOMContentLoaded', async () => {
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
  
});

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

function applySettings(settings) {
    const newTheme = settings.theme;
    console.log("set new theme", settings, settings.theme)
    if (newTheme === "default") document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', newTheme);
    // Set volume and font size as needed
}

async function loadSettings() {
    try {
        const response = await fetch('/api/settingsOverlay');
        const data = await response.text()
        document.getElementById('settingsContainer').innerHTML = data;

        // Open and close settings overlay

        const settingsOverlay = document.getElementById('settingsOverlay');
        const closeButton = document.getElementById('closeButton');
        const themeSelect = document.getElementById('themeSelect');

        const userSettings = await getSettings();
        console.log("Why wont u wrok", userSettings)
        closeButton.addEventListener('click', () => {
            settingsOverlay.style.display = 'none';
        });

        themeSelect.addEventListener('change', () => {
            const newTheme = themeSelect.value;
            console.log("selected theme", newTheme)
            userSettings.theme = newTheme
            console.log("set themes", userSettings)
            applySettings(userSettings)
            updateSettings(userSettings)
        });
        // Close overlay when clicking outside of content
        settingsOverlay.addEventListener('click', (event) => {
            if (event.target === settingsOverlay) {
                settingsOverlay.style.display = 'none';
            }
        });
    }
    catch { }
}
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