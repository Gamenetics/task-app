import { storeToken } from '../auth/tokens.js';
import { animate_error, safeFetch,createPasswordToggle } from '../utils.js';
import { syncTasksWithDB } from '../db/index.js';
import { toast } from '../toastManager.js';

document.getElementById("login").addEventListener("submit", async function (event) {
    event.preventDefault(); // Prevent default form submission

    const form = new FormData(event.target);
    const data = Object.fromEntries(form.entries());

    const invalidmessage = document.getElementById('invalid');

    if (data.name.length === 0 || data.password.length === 0) {
        return animate_error(invalidmessage, "All fields are required!");
    }
    if (data.name.length < 3 || data.name.length > 15 || data.password.length < 8 || data.password.length > 32) {
        return animate_error(invalidmessage, "Invalid username or password. Please try again.");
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
    const submitButton = event.target.querySelector('button[type="submit"]');
    try {
        
        submitButton.disabled = true;
        const response = await safeFetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });
        if (loadingIndicator && loadingIndicator.parentNode) {
            loadingIndicator.parentNode.removeChild(loadingIndicator);
        }
        const result = await response.json();
        await storeToken(result.accessToken); // Await for token storage
        try {
            const response = await safeFetch('/api/tasks');
            const tasks = await response.json();
            await syncTasksWithDB(tasks.data);
        } catch (error) {
            console.error('Error getting tasks:', error);
        }

        location.replace(result.redirect); // Redirect to dashboard
        //window.location.href 

    } catch (error) {
        if (loadingIndicator && loadingIndicator.parentNode) {
            loadingIndicator.parentNode.removeChild(loadingIndicator);
        }
        console.error("An error occurred: ", error);
        if (error.isOffline) {
            return toast.warning('Unable to login while offline');
        } else return animate_error(invalidmessage, error?.feedback);
    } finally {
        submitButton.disabled = false;
    }
});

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

createPasswordToggle(document.getElementById('togglePassword'), '.passwordinput');

//delete old service workers
if ('serviceWorker' in navigator) {
    // Get all service worker registrations
    navigator.serviceWorker.getRegistrations().then(function(registrations) {
        registrations.forEach(function(registration) {
            // Check if the registration's script URL does not include '?v=2'
            if (!registration.active.scriptURL.includes('?v=2')) {
                // Unregister the outdated service worker
                registration.unregister().then(function(success) {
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