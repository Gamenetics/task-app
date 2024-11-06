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