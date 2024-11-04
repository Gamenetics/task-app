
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

/**TODO Fix theme (save to db)
forget password
>>security question

change password

change login form to put? */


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
function debounce(func, delay) {
    let timeout;
    return function (...args) {
        if (timeout) {
            clearTimeout(timeout);
        }
        timeout = setTimeout(() => {
            func.apply(null, args);
        }, delay);
    };
}

const debouncedCheckForm = debounce(checkform, 300);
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
        const changePasswordForm = document.getElementById('changePasswordForm');
        changePasswordForm.addEventListener('input', function(event) {
            //if (event.target.id === "currentPassword") return;
            debouncedCheckForm()}
        );
        changePasswordForm.addEventListener('submit', (event) => {
            event.preventDefault();
            if (!checkform(true)) {
                return;//Client-side validation
            }
            const form = new FormData(event.target);
            const data = Object.fromEntries(form.entries());
            fetch('/api/changePassword', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                }).then(response => {
                    console.log("logging out")
                    if (response.ok) {
                        // Delete token from IndexedDB
                        deleteToken().then(() => {
                            // Redirect to login page after deleting the token
                            window.location.href = '/login';
                        });
                    } else {
                        response.json().then(response => {
                            animate_error(response.feedback)
                        });
                    
                    }
                })
                .catch(error => {
                    console.error("Error during logout: ", error);
                });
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
function checkform(bypass=false) {
    const formData = new FormData(document.getElementById('changePasswordForm'));
    const invalidmessage = document.getElementById('invalid')
    const untrimmed_newPassword = formData.get('newPassword');
    const newPassword = untrimmed_newPassword.trim();
    const confirmNewPassword = formData.get('confirmNewPassword').trim();
    const currentPassword = formData.get('currentPassword').trim();
    console.log(newPassword, confirmNewPassword)
    //passwordInput.value = password.trim()
    let errors = [];
    if (currentPassword.length < 8 || currentPassword.length > 32) errors.push("Invalid Password");
    if (newPassword.length < 8 || newPassword.length > 32) errors.push("Password must be 8-32 characters");
    //if-else because we don't want to show both errors at the same time
    else {
        if (!/[A-Z]/.test(newPassword)) errors.push("Atleast 1 Uppercase letter");
        if (!/[a-z]/.test(newPassword)) errors.push("Atleast 1 Lowercase letter");
        if (!/[0-9]/.test(newPassword)) errors.push("Atleast 1 Number");
        if (!/[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(newPassword)) errors.push("Atleast 1 Special character");
    }
    if (untrimmed_newPassword !== newPassword) errors.push("Leading and trailing are not allowed")
    if (errors.length == 0 && confirmNewPassword !== newPassword) errors.push("Passwords do not match")
    if (errors.length) {
        invalidmessage.innerHTML = errors.join("<br>");
        animate_error()
        return false;//Invalid
    }
    else {
        if (!bypass) invalidmessage.classList.remove('visible')
        return true;//Valid submission
    }
}

function animate_error(text=null) {
    const invalidmessage = document.getElementById('invalid')
    /*Animate error message with specified text**/
    if (!invalidmessage.classList.contains('visible')) invalidmessage.classList.add('visible');
    if (text) invalidmessage.textContent = text
    invalidmessage.classList.add('shake');
    setTimeout(() => {// Remove shake class after animation ends
        invalidmessage.classList.remove('shake');
        }, 300);
}   