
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

        // Code to handle the Change Password button and overlay
        document.getElementById('changePasswordButton').addEventListener('click', () => {
            document.getElementById('changePasswordOverlay').style.display = 'block';
        });

        document.getElementById('closePasswordOverlay').addEventListener('click', () => {
            document.getElementById('changePasswordOverlay').style.display = 'none';
        });

        document.getElementById('changePasswordForm').addEventListener('submit', async (event) => {
            event.preventDefault();
            const form = event.target;
            const currentPassword = form.currentPassword.value;
            const newPassword = form.newPassword.value;
            const confirmPassword = form.confirmNewPassword.value;
            console.log(currentPassword,newPassword,confirmPassword)
            if (newPassword !== confirmPassword) {
                alert('Passwords do not match');
                return;
            }
            try {
                const response = await fetch('/api/changePassword', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ currentPassword, newPassword })
                });
                if (response.ok) {
                    alert('Password changed');
                    form.reset();
                    document.getElementById('changePasswordOverlay').style.display = 'none';
                } else {
                    alert('Error changing password');
                }
            } catch (error) {
                console.error(error);
            }
        });
        // Code to handle the Add Security Question button and overlay
        document.getElementById('addSecurityQuestionButton').addEventListener('click', () => {
            document.getElementById('addSecurityQuestionOverlay').style.display = 'block';
        });

        document.getElementById('closeAddSecurityQuestionOverlay').addEventListener('click', () => {
            document.getElementById('addSecurityQuestionOverlay').style.display = 'none';
        });

        document.getElementById('addSecurityQuestionForm').addEventListener('submit', async (event) => {
            event.preventDefault();
            const form = event.target;
            const question = form.securityQuestion.value;
            const answer = form.securityAnswer.value;
            console.log(question, answer);
            try {
                const response = await fetch('/api/addSecurityQuestion', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ question, answer })
                });
                if (response.ok) {
                    alert('Security question added');
                    form.reset();
                    document.getElementById('addSecurityQuestionOverlay').style.display = 'none';
                } else {
                    alert('Error adding security question');
                }
            } catch (error) {
                console.error(error);
            }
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

