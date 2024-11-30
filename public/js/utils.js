// Adds a shake animation effect to error messages and updates their text
export function animate_error(invalidmessage, text) {
    // Make error visible if it isn't already
    if (!invalidmessage.classList.contains('visible')) {
        invalidmessage.classList.add('visible');
    }
    // Update message text if needed
    if (text) {
        invalidmessage.textContent = text;
    }
    // Add shake animation and remove it after 300ms
    invalidmessage.classList.add('shake');
    setTimeout(() => {
        invalidmessage.classList.remove('shake');
    }, 300);
}

export function createPasswordToggle(toggle,cssSelector) {
    toggle.addEventListener('change', function () {
        const Inputs = document.querySelectorAll(cssSelector);
        let state = this.checked ? 'text' : 'password';
        Inputs.forEach((input) => {
            input.type = state;
            input.setAttribute('aria-label', 
                `Password field, currently ${state === 'text' ? 'visible' : 'hidden'}`
            );
        });
    });
}

export function validateUsername(name) {
    return /^[\w-]{3,15}$/.test(name);
}

// Parses JSON response if its JSON
function parseResponse(response) {
    try {
        return response.json();
    } catch {
        return { feedback: 'Network response was not ok' };
    }
}

// Enhanced fetch with offline detection and error handling
export async function safeFetch(url, options) {
    try {
        // Attempt the fetch operation
        const response = await fetch(url, options);
        if (!response.ok) {
            //Attempt to return a response
            const errorData = await parseResponse(response);
            const error = new Error(errorData.feedback || 'Request failed');
            error.feedback = errorData.feedback;
            throw error;
        }
        return response;
    } catch (error) {
        // Special handling for network connectivity errors
        if (error instanceof TypeError && error.message === 'Failed to fetch') {
            const networkError = new Error('Network connectivity error');
            networkError.isOffline = true;
            throw networkError;
        }
        throw error;
    }
}

export function debounce(func, delay) {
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