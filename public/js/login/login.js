document.getElementById("login").addEventListener("submit", async function (event) {
    event.preventDefault(); // Prevent default form submission

    const form = new FormData(event.target);
    const data = Object.fromEntries(form.entries());

    if (data.name.length ===0 || data.password.length===0) {
        return animate_error("All fields are required!");
    }

    try {
        const response = await fetch('/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });

        const result = await response.json();

        if (response.ok) {
            await storeToken(result.token); // Await for token storage
            window.location.href = result.redirect; // Redirect to dashboard
        } else {
            return animate_error(result.data || "An error occurred!");
        }
    } catch (error) {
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
}