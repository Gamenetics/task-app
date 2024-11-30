import { animate_error, safeFetch, debounce, createPasswordToggle } from '../utils.js';
import { deleteToken } from '../auth/tokens.js';
import { toast } from '../toastManager.js';

export function initializePasswordChange() {
    const changePasswordOverlay = document.getElementById('changePasswordOverlay')
    const changePasswordForm = document.getElementById('changePasswordForm');
    const passwordToggle = document.getElementById('togglePassword');
    const invalidMessage = document.getElementById('invalid');

    document.getElementById('changePasswordButton').addEventListener('click', () => {
        changePasswordOverlay.style.display = 'block';
    });

    document.getElementById('closeChangePasswordOverlay').addEventListener('click', () => {
        changePasswordOverlay.style.display = 'none';
        passwordToggle.checked = false;

        document.querySelectorAll('.passwordinput').forEach(input => {
            input.type = 'password';
            input.setAttribute('aria-label', 'Password field, currently hidden');
        });
    });

    const debouncedCheck = debounce(() => checkPasswordForm(invalidMessage), 300);

    changePasswordForm.addEventListener('input', (event) => {
        // Skip if the input is from a checkbox
        if (event.target.type !== 'checkbox') {
            debouncedCheck();
        }
    });
    changePasswordForm.addEventListener('submit', (event) => {
        handlePasswordSubmit(event, invalidMessage);
    });
    createPasswordToggle(passwordToggle, '.passwordinput');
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
            animate_error(invalidMessage, error.feedback);
            console.error('Error:', error);
        }
    }
}
