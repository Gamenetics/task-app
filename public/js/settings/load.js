import { getSettings, updateSettings } from './settings.js';
import { animate_error } from '../utils.js';
import { deleteToken } from '../auth/tokens.js';
let invalidmessage = null//Using a global variable makes it significantly easier as checkform is used in debouncedCheckForm
const fontSizeLabels = ['Very Small', 'Small', 'Normal', 'Large', 'Very Large'];
const fontSizeValues = [10, 13, 16, 19, 21];

function applySettings(settings) {
    const newTheme = settings.theme;
    if (newTheme === "default") document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', newTheme);
    document.documentElement.style.setProperty('--font-size', fontSizeValues[settings.fontSize]);
    // Remove the direct body style manipulation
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

async function loadSettingsUI(userSettings) {
    try {
        const response = await fetch('/api/settingsOverlay');
        const data = await response.text()
        document.getElementById('settingsContainer').innerHTML = data;

        // Open and close settings overlay
        
        const usernameDisplay = document.getElementById('usernameDisplay');
        const settingsOverlay = document.getElementById('settingsOverlay');
        const closeButton = document.getElementById('closeButton');
        const themeSelect = document.getElementById('themeSelect');
        invalidmessage = document.getElementById('invalid')
        const invalidSecurityQuestion = document.getElementById('invalidSecurityQuestion')

        const fontSizeSlider = document.getElementById('font-size-slider');
        const fontSizeValue = document.getElementById('font-size-value');
        async function handleSettingChange(type, value) {
            try {
                userSettings[type] = value;
                applySettings(userSettings);
                await updateSettings(userSettings);
            } catch (error) {
                console.error("Error updating setting:", error);
            }
        }

        const responseUser = await fetch('/api/username');
        const userNameData = await responseUser.json();
        usernameDisplay.textContent = userNameData.username;
        // Set the current theme as the selected option
        themeSelect.value = userSettings.theme;
        fontSizeSlider.value = userSettings.fontSize
        console.log(userSettings.fontSize)
        fontSizeValue.textContent = fontSizeLabels[userSettings.fontSize];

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

        // Code to handle the Change Password button and overlay
        document.getElementById('changePasswordButton').addEventListener('click', () => {
            document.getElementById('changePasswordOverlay').style.display = 'block';
        });

        document.getElementById('closePasswordOverlay').addEventListener('click', () => {
            document.getElementById('changePasswordOverlay').style.display = 'none';
        });
        const changePasswordForm = document.getElementById('changePasswordForm');
        changePasswordForm.addEventListener('input', function (event) {
            //if (event.target.id === "currentPassword") return;
            debouncedCheckForm()
        }
        );
        changePasswordForm.addEventListener('submit', (event) => {
            event.preventDefault();
            if (!checkform(true)) {
                return null;//Client-side validation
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
                if (response.ok) {
                    // Delete token from IndexedDB
                    deleteToken().then(() => {
                        // Redirect to login page after deleting the token
                        window.location.href = '/login';
                    });
                } else {
                    response.json().then(response => {
                        animate_error(invalidmessage, response.feedback)
                    });

                }
            })
                .catch(error => {
                    console.error("Error during logout: ", error);
                });
        });
        // Code to handle the Add Security Question button and overlay
        const securityQuestionEditor = document.getElementById('securityQuestionEditor')
        document.getElementById('securityQuestionButton').addEventListener('click', () => {
            securityQuestionEditor.style.display = 'block';
        });

        document.getElementById('closeSecurityQuestionEditor').addEventListener('click', () => {
            securityQuestionEditor.style.display = 'none';
        });

        securityQuestionEditor.addEventListener('submit', async (event) => {
            event.preventDefault();
            const form = event.target;
            const question = form.securityQuestion.value;
            const answer = form.securityAnswer.value.trim().toLowerCase();
            if (answer.length < 1) {
                return animate_error(invalidSecurityQuestion, "Answer cannot be empty");
            }
            else if (!/[a-zA-Z0-9 ]+/.test(answer)) {
                return animate_error(invalidSecurityQuestion, "Answer can only contain letters and numbers");
            }
            const data = `${question}:${answer}`;
            try {
                const response = await fetch('/api/setSecurityQuestion', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ data })
                });
                if (response.ok) {
                    alert('Security question added');
                    document.getElementById('securityQuestionEditor').style.display = 'none';
                } else {
                    return animate_error(invalidSecurityQuestion, 'Error adding security question');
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
    catch (error) {
        console.error("Error loading settings:", error);
    }
}

function checkform(bypass = false) {
    const formData = new FormData(document.getElementById('changePasswordForm'));
    const untrimmed_newPassword = formData.get('newPassword');
    const newPassword = untrimmed_newPassword.trim();
    const confirmNewPassword = formData.get('confirmNewPassword').trim();
    const currentPassword = formData.get('currentPassword').trim();

    let errors = [];
    if (bypass && currentPassword.length < 8 || currentPassword.length > 32) errors.push("Invalid password");
    else if (newPassword.length < 8 || newPassword.length > 32) errors.push("Password must be 8-32 characters");
    //if-else because we don't want to show both errors at the same time
    else {
        if (!/[A-Z]/.test(newPassword)) errors.push("Atleast 1 Uppercase letter");
        if (!/[a-z]/.test(newPassword)) errors.push("Atleast 1 Lowercase letter");
        if (!/[0-9]/.test(newPassword)) errors.push("Atleast 1 Number");
        if (!/[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(newPassword)) errors.push("Atleast 1 Special character");
    }
    if (untrimmed_newPassword !== newPassword) errors.push("Leading and trailing are not allowed")
    if (errors.length == 0 && confirmNewPassword !== newPassword) errors.push("Passwords do not match")
    else if (errors.length == 0 && currentPassword === newPassword) errors.push("Can't use the same password!")
    if (errors.length && newPassword.length > 0) {
        invalidmessage.innerHTML = errors.join("<br>");
        animate_error(invalidmessage)
        return false;//Invalid
    }
    else {
        if (!bypass) invalidmessage.classList.remove('visible')
        return true;//Valid submission
    }
}

export {
    loadSettingsUI,
    applySettings
};
