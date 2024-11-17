const invalidmessage = document.getElementById('invalid')

document.getElementById('togglePassword').addEventListener('change', function() {
    const Inputs = document.querySelectorAll('.passwordinput');
    let state = this.checked ? 'text': 'password';
    Inputs.forEach((element) => {
        element.type= state;
    });
});