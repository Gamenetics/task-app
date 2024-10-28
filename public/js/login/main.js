const invalidmessage = document.getElementById('invalid')

document.getElementById('togglePassword').addEventListener('change', function() {
    const Inputs = document.querySelectorAll('.passwordinput');
    let state = this.checked ? 'text': 'password';
    Inputs.forEach((element) => {
        element.type= state;
    });
});

/**
 * Animates the error message with text
 * @param {text} text - Specified text.
 */
function animate_error(text=null) {
    /*Animate error message with specified text**/
    if (!invalidmessage.classList.contains('visible')) invalidmessage.classList.add('visible');
    if (text) invalidmessage.textContent = text
    invalidmessage.classList.add('shake');
    setTimeout(() => {// Remove shake class after animation ends
        invalidmessage.classList.remove('shake');
        }, 300);
}   