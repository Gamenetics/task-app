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

// Converts a date string into a human-readable format with time
export function formatDate(dateString) {
    const date = new Date(dateString);
    // Configure date formatting options for full date and time display
    const options = {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: false,
    };
    return new Intl.DateTimeFormat('en-US', options).format(date);
}

export function validateUsername(name) {
    return /^[\w-]{3,15}$/.test(name);
}