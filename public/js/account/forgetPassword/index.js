import { toast } from "../../toastManager.js";
import { animate_error, validateUsername, safeFetch, createPasswordToggle, debounce } from "../../utils.js";

// Get DOM elements
const forgotPasswordOverlay = document.getElementById('forgotPasswordOverlay');
const forgotPasswordForm = document.getElementById('forgotPasswordForm');

const securityQuestionOverlay = document.getElementById('securityQuestionOverlay');
const securityQuestionForm = document.getElementById('securityQuestionForm');

const changePasswordOverlay = document.getElementById('changePasswordOverlay');
const changePasswordForm = document.getElementById('changePasswordForm');
const changePasswordToggle = document.getElementById('toggleChangePassword')

const forgetPasswordName = document.getElementById('forgetName');

const invalidName = document.getElementById('nameInvalid')
const invalidAnswer = document.getElementById('answerInvalid')
const invalidChange = document.getElementById('invalidChange')

const securityQuestionDisplay = document.getElementById('securityQuestionDisplay');

// Event listeners for showing/hiding forgot password overlay
document.getElementById('forgotPasswordLink').addEventListener('click', function () {
    forgotPasswordOverlay.style.display = 'block';
});

document.getElementById('closeForgotPasswordOverlay').addEventListener('click', function () {
    forgotPasswordOverlay.style.display = 'none';
    forgotPasswordForm.reset();
});

// Handle security question form submission
securityQuestionOverlay.addEventListener('submit', async function (event) {
    event.preventDefault();
    await checkSecurityAnswer(event);
});

// Handle forgot password form submission
// Validates username and fetches security question
forgotPasswordForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    const name = forgetPasswordName.value.trim().toLowerCase();
    if (!validateUsername(name)) {
        return animate_error(invalidName, 'Invalid username');;
    }
    const submitButton = event.target.querySelector('button[type="submit"]');
    try {
        submitButton.disabled = true;
        //will Throw error if the user is not found
        await safeFetch('/api/users/search', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name })
        });
        const response = await safeFetch('/api/users/getSecurityQuestion', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name })
        });
        const { question } = await response.json();
        securityQuestionDisplay.textContent = question.split(':')[0];//Security question without the answer
        forgotPasswordOverlay.style.display = 'none';
        securityQuestionOverlay.style.display = 'block';
    }
    catch (error) {
        if (error.isOffline) {
            return toast.warning('Unable to reset password while offline');
        } else {
            animate_error(invalidName, error.feedback);
            console.error('Error resetting password:', error);
        }

    } finally {
        submitButton.disabled = false;
    }
});

// Event listener to close security question overlay and return to forgot password
document.getElementById('closeSecurityQuestionOverlay').addEventListener('click', function () {
    securityQuestionOverlay.style.display = 'none';
    forgotPasswordOverlay.style.display = 'block';
    securityQuestionForm.reset();
});

// Debounce the form validation to prevent excessive checking
const debouncedCheckForm = debounce(checkform, 300);
changePasswordForm.addEventListener('input', (event) =>{
    // Skip if the input is from a checkbox
    if (event.target.type !== 'checkbox') {
        debouncedCheckForm();
    }
});

// Function to verify the security question answer
async function checkSecurityAnswer(event) {
    const userAnswer = document.getElementById('securityQuestionAnswer').value.trim().toLowerCase();
    if (!userAnswer) return animate_error(invalidAnswer, 'Answer is required');
    const name = forgetPasswordName.value.trim().toLowerCase();
    const submitButton = event.target.querySelector('button[type="submit"]');
    try {
        submitButton.disabled = true;
        await safeFetch('/api/users/verifySecurityQuestion', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userAnswer, name })
        });
        forgotPasswordOverlay.style.display = 'none';
        securityQuestionOverlay.style.display = 'none';
        changePasswordOverlay.style.display = 'block';
    } catch (error) {
        if (error.isOffline) {
            return toast.warning('Unable to change password while offline');
        } else {
            animate_error(invalidAnswer, error.feedback);
            console.error('Error:', error);
        } 
    } finally {
        submitButton.disabled = false;
    }
}

// Function to reset password fields and their visibility state
function resetPasswordFields() {
    changePasswordToggle.checked = false;
    
    document.querySelectorAll('.changePasswordInput').forEach(input => {
        input.type = 'password';
        input.setAttribute('aria-label', 'Password field, currently hidden');
    });
}

// Handle password change form submission
// Validates new password and sends reset request
changePasswordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!checkform(true)) {
        return;//Client-side validation
    }
    const name = forgetPasswordName.value.trim().toLowerCase();
    const submitButton = event.target.querySelector('button[type="submit"]');
    try {
        submitButton.disabled = true;
        
        const form = new FormData(event.target);
        const data = Object.fromEntries(form.entries());
        data.name = name;
        await safeFetch('/api/users/resetPassword', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        resetPasswordFields()
        forgotPasswordOverlay.style.display = 'none';
        securityQuestionOverlay.style.display = 'none';
        changePasswordOverlay.style.display = 'none';
        forgotPasswordForm.reset();
        securityQuestionForm.reset();
        changePasswordForm.reset();
        toast.success('Password reset successfully!');
    }
    catch (error) {
        if (error.isOffline) {
            return toast.warning('Unable to reset password while offline');
        } else {
            animate_error(invalidChange, error.feedback)
            console.error("Error during logout: ", error);
        }
    } finally {
        submitButton.disabled = false;
    }
});

// Event listener to close change password overlay and return to security question
document.getElementById('closeChangePasswordOverlay').addEventListener('click', function () {
    securityQuestionOverlay.style.display = 'block';
    changePasswordOverlay.style.display = 'none';
    securityQuestionForm.reset();
    changePasswordForm.reset();
    resetPasswordFields()
});

// Function to validate password requirements
// Returns true if password meets all criteria, false otherwise
// Checks for length, uppercase, lowercase, numbers, and special characters
function checkform(bypass = false) {
    const formData = new FormData(document.getElementById('changePasswordForm'));
    const untrimmed_newPassword = formData.get('newPassword');
    const newPassword = untrimmed_newPassword.trim();
    const confirmNewPassword = formData.get('confirmNewPassword').trim();
    let errors = [];
    //if-else because we don't want to show both errors at the same time
    if (newPassword.length > 0 || bypass) {
        if (newPassword.length < 8 || newPassword.length > 32) errors.push("Password must contain 8-32 characters");
        if (!/[A-Z]/.test(newPassword)) errors.push("Atleast 1 Uppercase letter");
        if (!/[a-z]/.test(newPassword)) errors.push("Atleast 1 Lowercase letter");
        if (!/[0-9]/.test(newPassword)) errors.push("Atleast 1 Number");
        if (!/[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(newPassword)) errors.push("Atleast 1 Special character");
    }
    if (untrimmed_newPassword !== newPassword) errors.push("Leading and trailing spaces` are not allowed")
    else if (errors.length == 0 && confirmNewPassword !== newPassword && (confirmNewPassword.length > 0 || bypass)) errors.push("Passwords do not match")
    if (errors.length) {
        invalidChange.innerHTML = errors.join("<br>");
        animate_error(invalidChange)
        return false;//Invalid
    }
    else {
        if (!bypass) invalidChange.classList.remove('visible')
        return true;//Valid submission
    }
}

// Initialise password toggle functionality for the change password form
createPasswordToggle(changePasswordToggle, '.changePasswordInput');