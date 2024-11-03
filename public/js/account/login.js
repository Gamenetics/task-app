document.getElementById("login").addEventListener("submit", async function (event) {
    event.preventDefault(); // Prevent default form submission

    const form = new FormData(event.target);
    const data = Object.fromEntries(form.entries());

    if (data.name.length === 0 || data.password.length === 0) {
        return animate_error("All fields are required!");
    }
    if (data.name.length < 3 || data.name.length > 15 || data.password.length < 8 || data.password.length > 32) {
        return animate_error("Invalid username or password. Please try again.");
    }
    const loadingIndicator = document.createElement('div');
    loadingIndicator.classList.add('loading-indicator');

    const spinner = document.createElement('div');
    spinner.classList.add('spinner');
    loadingIndicator.appendChild(spinner);

    const loadingText = document.createElement('span');
    loadingText.textContent = 'Loading...';
    loadingIndicator.appendChild(loadingText);

    document.body.appendChild(loadingIndicator);
    try {
        const response = await fetch('/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });
        // Hide loading indicator
        document.body.removeChild(loadingIndicator);
        const result = await response.json();
        console.log(result)
        if (response.ok) {
            await storeToken(result.accessToken); // Await for token storage
            window.location.href = result.redirect; // Redirect to dashboard
        } else {
            return animate_error(result.feedback || "An error occurred!");
        }
    } catch (error) {
        document.body.removeChild(loadingIndicator);
        console.error("An error occurred: ", error); // Log the error
        return animate_error("An error occurred!");
    }
});

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('success') === 'true') {
    const toast = document.getElementById('toast');
    toast.classList.add('show'); // Add class to show the toast
    toast.style.display = "block"; // Ensure it is displayed
    setTimeout(() => {
        toast.classList.remove('show'); // Hide after the animation
        toast.style.display = "none"; // Remove from display
    }, 3000); // Keep it for 3 seconds
} else if (urlParams.get('invalid') === 'true') {
    const toast = document.getElementById('toast2');
    toast.classList.add('show'); // Add class to show the toast
    toast.style.display = "block"; // Ensure it is displayed
    setTimeout(() => {
        toast.classList.remove('show'); // Hide after the animation
        toast.style.display = "none"; // Remove from display
    }, 3000); // Keep it for 3 seconds
}