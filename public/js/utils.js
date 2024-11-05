function animate_error(invalidmessage,text=null) {
    /*Animate error message with specified text**/
    if (!invalidmessage.classList.contains('visible')) invalidmessage.classList.add('visible');
    if (text) invalidmessage.textContent = text
    invalidmessage.classList.add('shake');
    setTimeout(() => {// Remove shake class after animation ends
        invalidmessage.classList.remove('shake');
        }, 300);
}   
export {
    animate_error,
  };