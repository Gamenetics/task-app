import { animate_error } from '../utils.js';
const signUpForm = document.getElementById("signup");
signUpForm.addEventListener("submit", async function (event) {
    event.preventDefault(); // Prevent default form submission
    if (!checkform(true)) return; // Client-side validation

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    try {
        const response = await fetch('/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });

        const result = await response.json();

        if (response.ok) {
            window.location.href = result.redirect;
        } else if (result.feedback === "reject") {
            animate_error(invalidmessage,result.feedback);
        } else {
            animate_error(invalidmessage,result.feedback);
        }
    } catch (error) {
        console.error('Error:', error);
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

signUpForm.addEventListener('input', function() {
    debouncedCheckForm()});
function checkform(bypass=false) {
    const formData = new FormData(signUpForm);
    const name = formData.get('name').trim();
    const confirmPassword = formData.get('confirm_password').trim();
    const untrimmed_password = formData.get('password');
    const password = untrimmed_password.trim()
    //passwordInput.value = password.trim()
    let errors = [];
    if (name.length < 3 || name.length > 15) errors.push("Name must be 3-15 characters");
    else if (password.length < 8 || password.length > 32) errors.push("Password must be 8-32 characters");
    //if-else because we don't want to show both errors at the same time
    else {
        if (!/[A-Z]/.test(password)) errors.push("Atleast 1 Uppercase letter");
        if (!/[a-z]/.test(password)) errors.push("Atleast 1 Lowercase letter");
        if (!/[0-9]/.test(password)) errors.push("Atleast 1 Number");
        if (!/[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(password)) errors.push("Atleast 1 Special character");
    }
    
    if (untrimmed_password !== password) errors.push("Remove spaces before and after the password")//Leading and trailing whitespaceare not allowed
    else if (errors.length == 0 && name === password) errors.push("Password cannot be the same as your username")
    else if (errors.length == 0 && confirmPassword !== password) errors.push("Passwords do not match")
    if (errors.length) {
        invalidmessage.innerHTML = errors.join("<br>");
        animate_error(invalidmessage)
        return false;//Invalid
    }
    else {
        if (!bypass) invalidmessage.classList.remove('visible')
        return true;//Valid submission
    }
}
