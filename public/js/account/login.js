import { storeToken } from '../auth/tokens.js';
import { animate_error } from '../utils.js';
import { syncTasksWithDB } from '../db/index.js';
import { safeFetch } from '../networkManager.js';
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

    try {
        const response = await fetch('/api/login', {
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
        if (response.ok) {
            await storeToken(result.accessToken); // Await for token storage
            try {
                const response = await fetch('/api/tasks');
                const tasks = await response.json();
                await syncTasksWithDB(tasks.data);
              } catch (error) {
                console.error('Error fetching tasks:', error);
            }
            
            location.replace(result.redirect); // Redirect to dashboard
            //window.location.href 
        } else {
            return animate_error(invalidmessage, result.feedback || "An error occurred!");
        }
    } catch (error) {
        if (loadingIndicator && loadingIndicator.parentNode) {
            loadingIndicator.parentNode.removeChild(loadingIndicator);
        }
        console.error("An error occurred: ", error); // Log the error
        return animate_error(invalidmessage,"An error occurred!");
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
    toast.success('Password changed successfully! Please log in again'); }