import { storeToken } from '../auth/tokens.js';
import { animate_error, safeFetch, createPasswordToggle } from '../utils.js';
import { syncTasksWithDB } from '../db/index.js';
import { toast } from '../toastManager.js';

// Add event listener for form submission
document.getElementById("login").addEventListener("submit", async function (event) {
    event.preventDefault(); // Prevent default form submission

    const form = new FormData(event.target); // Get form data
    const data = Object.fromEntries(form.entries()); // Convert form data to an object

    const invalidmessage = document.getElementById('invalid');

    // Validate form fields
    if (data.name.length === 0 || data.password.length === 0) {
        return animate_error(invalidmessage, "All fields are required!");
    }
    if (data.name.length < 3 || data.name.length > 15 || data.password.length < 8 || data.password.length > 32) {
        return animate_error(invalidmessage, "Invalid username or password. Please try again.");
    }

    // Create loading indicator
    const loadingIndicator = document.createElement('div');
    loadingIndicator.classList.add('loading-indicator');

    const spinner = document.createElement('div');
    spinner.classList.add('spinner');
    loadingIndicator.appendChild(spinner);

    const loadingText = document.createElement('span');
    loadingText.textContent = 'Loading...';
    loadingIndicator.appendChild(loadingText);

    document.body.appendChild(loadingIndicator);
    const submitButton = event.target.querySelector('button[type="submit"]');
    try {
        submitButton.disabled = true; // Disable submit button to prevent multiple submissions
        const response = await safeFetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data), // Send form data as JSON
        });
        if (loadingIndicator && loadingIndicator.parentNode) {
            loadingIndicator.parentNode.removeChild(loadingIndicator); // Remove loading indicator
        }
        const result = await response.json(); // Parse JSON response
        await storeToken(result.accessToken); // Await for token storage
        try {
            const response = await safeFetch('/api/tasks');
            const tasks = await response.json();
            await syncTasksWithDB(tasks.data); // Sync tasks with database
        } catch (error) {
            console.error('Error getting tasks:', error);
        }

        location.replace(result.redirect); // Redirect to dashboard
    } catch (error) {
        if (loadingIndicator && loadingIndicator.parentNode) {
            loadingIndicator.parentNode.removeChild(loadingIndicator); // Remove loading indicator
        }
        console.error("An error occurred: ", error);
        if (error.isOffline) {
            return toast.warning('Unable to login while offline'); // Show offline warning
        } else return animate_error(invalidmessage, error?.feedback); // Show error feedback
    } finally {
        submitButton.disabled = false; // Re-enable submit button
    }
});

// Show toast messages based on URL parameters
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.has('created')) {
    toast.success('Account created successfully!');
} else if (urlParams.has('invalid')) {
    toast.error('Session Expired!');
} else if (urlParams.has('logout')) {
    toast.info('You have been logged out!');
} else if (urlParams.has('changedPassword')) {
    toast.success('Password changed successfully! Please log in again');
}

// Create password toggle functionality
createPasswordToggle(document.getElementById('togglePassword'), '.passwordinput');

// Delete old service workers
if ('serviceWorker' in navigator) {
    // Get all service worker registrations
    navigator.serviceWorker.getRegistrations().then(function (registrations) {
        registrations.forEach(function (registration) {
            // Check if the registration's script URL does not include current version
            if (!registration.active.scriptURL.includes('?v=1.5.1')) {
                // Unregister the outdated service worker
                registration.unregister().then(function (success) {
                    if (success) {
                        console.log('Outdated service worker unregistered');
                    } else {
                        console.log('Failed to unregister outdated service worker');
                    }
                });
            }
        });
    });
}