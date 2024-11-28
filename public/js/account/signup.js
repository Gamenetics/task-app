import { animate_error } from '../utils.js';
import { toast } from '../toastManager.js';
import { safeFetch } from '../networkManager.js';

const signUpForm = document.getElementById("signup");
signUpForm.addEventListener("submit", async function (event) {
    event.preventDefault(); // Prevent default form submission
    if (!checkform(true)) return; // Client-side validation
    const submitButton = event.target.querySelector('button[type="submit"]');
    try {
        submitButton.disabled = true;

        const formData = new FormData(event.target);
        const data = Object.fromEntries(formData.entries());
        const response = await safeFetch('/api/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        const result = await response.json();
        location.replace(result.redirect);
    } catch (error) {
        if (error.isOffline) {
            return toast.warning('Unable to sign up while offline');
        } else {
            console.error('Error:', error);
            animate_error(invalidmessage,error?.feedback);
        }
    } finally {
        submitButton.disabled = false;
    }
});

/**
 * Delay function
 * @param {func} function - function.
 * * @param {delay} delay - delay in ms.
 */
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
const invalidmessage = document.getElementById('invalid');
let activeField = ''; // Track which field is being edited

signUpForm.addEventListener('input', (event) => {
    activeField = event.target.name; // Update active field
    debouncedCheckForm();
});

function checkform(bypass=false) {
    const formData = new FormData(signUpForm);
    const name = formData.get('name').trim();
    const confirmPassword = formData.get('confirm_password').trim();
    const untrimmed_password = formData.get('password');
    const password = untrimmed_password.trim()
    let errors = [];
    if (name.length < 3 || name.length > 15) errors.push("Name must be 3-15 characters");
    if (!/^[\w-]+$/.test(name)) errors.push("Name can contain letters, numbers, - or _");
    //if-else because we don't want to show both errors at the same time
    else if (password.length > 0 || bypass) {
        errors.push("Password must contain:");
        if (password.length < 8 || password.length > 32) errors.push("8-32 characters");
        if (!/[A-Z]/.test(password)) errors.push("Atleast 1 Uppercase letter");
        if (!/[a-z]/.test(password)) errors.push("Atleast 1 Lowercase letter");
        if (!/[0-9]/.test(password)) errors.push("Atleast 1 Number");
        if (!/[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(password)) errors.push("Atleast 1 Special character");
        if (errors.length === 1) errors = []; // Remove the header if no actual password errors
    }

    if (untrimmed_password !== password) errors.push("Remove spaces before and after the password")//Leading and trailing whitespaceare not allowed
    else if (errors.length == 0 && name === password) errors.push("Password cannot be the same as your username")
    else if (errors.length == 0 && confirmPassword !== password && (confirmPassword.length > 0 || bypass)) errors.push("Passwords do not match")
    if (errors.length) {
        const Feedback = errors.join("<br>");
        invalidmessage.innerHTML = Feedback;
        
        // Only animate if the error is related to the field being edited
        const shouldAnimate = 
            (activeField === 'name' && errors[0].includes('Name')) ||
            (activeField === 'password' && errors[0].includes('Password must contain:')) ||
            (activeField === 'confirm_password' && errors[0].includes('Passwords do not match'));
            
        if (shouldAnimate || bypass) {
            animate_error(invalidmessage);
        }
        return false;//Invalid
    }
    else {
        if (!bypass) {
            invalidmessage.classList.remove('visible');
        }
        return true;//Valid submission
    }
}
