document.getElementById("signup").addEventListener("submit", async function (event) {
    event.preventDefault(); // Prevent default form submission
    if (!checkform(true)) {
        return;//Client-side validation
    }
    const form = new FormData(event.target);
    const data = Object.fromEntries(form.entries());
    try {
        const response = await fetch('/signup', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });

        const result = await response.json();
        console.log("testing reject feedback",result,!result)
        if (result.feedback == "reject") return animate_error();
        if (response.ok) window.location.href = result.redirect;
        else {
            animate_error(result.feedback)
        }
    } catch (error) {
        console.error('Error:', error);
    }
});

const nameInput = document.getElementById("name");
const passwordInput = document.getElementById("password");
const passwordInput2 = document.getElementById("confirm_password");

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

nameInput.addEventListener('input', function() {
    debouncedCheckForm()});
passwordInput.addEventListener('input', function() {
    debouncedCheckForm()});
passwordInput2.addEventListener('input', function() {
    debouncedCheckForm()});

function checkform(bypass=false) {
    const untrimmed_password = passwordInput.value;
    const password = untrimmed_password.trim()
    const confirmpassword = passwordInput2.value.trim();
    const name = nameInput.value.trim();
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
    if (untrimmed_password !== password.trim()) errors.push("Leading and trailing are not allowed")
    if (errors.length == 0 && confirmpassword !== password) errors.push("Passwords do not match")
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