import { animate_error, safeFetch, createPasswordToggle, debounce } from '../utils.js';
import { toast } from '../toastManager.js';

// Get the signup form element
const signUpForm = document.getElementById("signup");

// Add event listener for form submission
signUpForm.addEventListener("submit", async function (event) {
    event.preventDefault(); // Prevent default form submission
    if (!checkform(true)) return; // Client-side validation
    const submitButton = event.target.querySelector('button[type="submit"]');
    try {
        submitButton.disabled = true; // Disable submit button to prevent multiple submissions

        const formData = new FormData(event.target); // Get form data
        const data = Object.fromEntries(formData.entries()); // Convert form data to an object
        const response = await safeFetch('/api/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data), // Send form data as JSON
        });
        const result = await response.json(); // Parse JSON response
        location.replace(result.redirect); // Redirect to the specified URL
    } catch (error) {
        if (error.isOffline) {
            return toast.warning('Unable to sign up while offline'); // Show offline warning
        } else {
            console.error('Error:', error);
            animate_error(invalidmessage, error?.feedback); // Show error feedback
        }
    } finally {
        submitButton.disabled = false; // Re-enable submit button
    }
});

// Debounce function to delay form validation
const debouncedCheckForm = debounce(checkform, 300);
const invalidmessage = document.getElementById('invalid');
let activeField = ''; // Track which field is being edited

// Add event listener for form input
signUpForm.addEventListener('input', (event) => {
    activeField = event.target.name; // Update active field
    debouncedCheckForm(); // Validate form with debounce
});

// Function to check form validity
function checkform(bypass = false) {
    const formData = new FormData(signUpForm);
    const name = formData.get('name').trim();
    const confirmPassword = formData.get('confirm_password').trim();
    const untrimmed_password = formData.get('password');
    const password = untrimmed_password.trim();
    let errors = [];

    // Validate name
    if (name.length < 3 || name.length > 15) errors.push("Name must be 3-15 characters");
    else if (!/^[\w-]+$/.test(name)) errors.push("Name can contain letters, numbers, - or _");

    // Validate password
    else if (password.length > 0 || bypass) {
        errors.push("Password must contain:");
        if (password.length < 8 || password.length > 32) errors.push("8-32 characters");
        if (!/[A-Z]/.test(password)) errors.push("Atleast 1 Uppercase letter");
        if (!/[a-z]/.test(password)) errors.push("Atleast 1 Lowercase letter");
        if (!/[0-9]/.test(password)) errors.push("Atleast 1 Number");
        if (!/[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(password)) errors.push("Atleast 1 Special character");
        if (errors.length === 1) errors = []; // Remove the header if no actual password errors
    }

    // Additional password checks
    //Use else if so that the user is not overwhelmed with multiple error messages
    if (untrimmed_password !== password) errors.push("Remove spaces before and after the password");
    else if (errors.length == 0 && name === password) errors.push("Password cannot be the same as your username");
    else if (errors.length == 0 && confirmPassword !== password && (confirmPassword.length > 0 || bypass)) errors.push("Passwords do not match");

    // Display errors if any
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
        return false; // Invalid
    } else {
        if (!bypass) {
            invalidmessage.classList.remove('visible');
        }
        return true; // Valid submission
    }
}

// Create password toggle functionality
createPasswordToggle(document.getElementById('togglePassword'), '.passwordinput');