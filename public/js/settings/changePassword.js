import { animate_error, checkOnlineStatus } from '../utils.js';
import { deleteToken } from '../auth/tokens.js';
import { safeFetch } from '../networkManager.js';
import { toast } from '../toastManager.js';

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

export function initializePasswordChange() {
    const invalidMessage = document.getElementById('invalid');
    const changePasswordForm = document.getElementById('changePasswordForm');

    document.getElementById('changePasswordButton').addEventListener('click', () => {
        if (!checkOnlineStatus()) return;
        document.getElementById('changePasswordOverlay').style.display = 'block';
    });

    document.getElementById('closePasswordOverlay').addEventListener('click', () => {
        document.getElementById('changePasswordOverlay').style.display = 'none';
    });

    const debouncedCheck = debounce(() => checkPasswordForm(invalidMessage), 300);

    changePasswordForm.addEventListener('input', debouncedCheck);

    changePasswordForm.addEventListener('submit', (event) => {
        handlePasswordSubmit(event, invalidMessage);
    });
}

function checkPasswordForm(invalidMessage, bypass = false) {
    const formData = new FormData(document.getElementById('changePasswordForm'));
    const untrimmed_newPassword = formData.get('newPassword');
    const newPassword = untrimmed_newPassword.trim();
    const confirmNewPassword = formData.get('confirmNewPassword').trim();
    const currentPassword = formData.get('currentPassword').trim();
    let errors = [];
    if (currentPassword.length < 8 || currentPassword.length > 32) errors.push("Invalid password");
    else if (newPassword.length > 0 || bypass) {
        if (newPassword.length < 8 || newPassword.length > 32) errors.push("Password must contain 8-32 characters");
        if (!/[A-Z]/.test(newPassword)) errors.push("Atleast 1 Uppercase letter");
        if (!/[a-z]/.test(newPassword)) errors.push("Atleast 1 Lowercase letter");
        if (!/[0-9]/.test(newPassword)) errors.push("Atleast 1 Number");
        if (!/[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(newPassword)) errors.push("Atleast 1 Special character");
    }
    if (untrimmed_newPassword !== newPassword) errors.push("Leading and trailing are not allowed")
    if (errors.length == 0 && confirmNewPassword !== newPassword && (confirmNewPassword.length > 0 || bypass)) errors.push("Passwords do not match")
    else if (errors.length == 0 && currentPassword === newPassword) errors.push("Can't use the same password!")

    if (errors.length) {
        invalidMessage.innerHTML = errors.join("<br>");
        animate_error(invalidMessage)
        return false;
    }
    else {
        if (!bypass) invalidMessage.classList.remove('visible')
        return true;
    }
}

async function handlePasswordSubmit(event, invalidMessage) {
    event.preventDefault();
    if (!checkPasswordForm(invalidMessage, true)) {
        return null;
    }

    const form = new FormData(event.target);
    const data = Object.fromEntries(form.entries());

    try {
        await safeFetch('/api/users/changePassword', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        await deleteToken();
        location.replace('/login?changedPassword');
    } catch (error) {
        if (error.isOffline) {
            return toast.warning('Unable to change password while offline');
        } else {
            const responseData = await response.json();
            animate_error(invalidMessage, responseData.feedback);
            console.error('Error:', error);
        }
    }
}
