/**
 * Animates the error message with the specified text.
 * @param {HTMLElement} invalidmessage - The element to animate.
 * @param {string} [text] - The text to display in the error message.
 */
export function animate_error(invalidmessage, text) {
    if (!invalidmessage.classList.contains('visible')) {
        invalidmessage.classList.add('visible');
    }
    if (text) {
        invalidmessage.textContent = text;
    }
    invalidmessage.classList.add('shake');
    setTimeout(() => {
        invalidmessage.classList.remove('shake');
    }, 300);
}

export function formatDate(dateString) {
    const date = new Date(dateString);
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

export function sanitiseInput(input) {
    // Type validation
    if (typeof input !== 'string') {
        input = String(input || '');
    }
    
    return input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/`/g, '&#x60;')
        .trim();
}

export function sanitizeServerInput(input) {
    if (!input) return '';
    return input
        .replace(/[^\w\s@.-]/g, '') // Only allow letters, numbers, @, dots, hyphens
        .trim();
}