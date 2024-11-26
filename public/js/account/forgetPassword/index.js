import { safeFetch } from '../../networkManager.js';
import { animate_error } from "../../utils.js";

const forgotPasswordOverlay = document.getElementById('forgotPasswordOverlay');
const forgotPasswordForm = document.getElementById('forgotPasswordForm');

const securityQuestionOverlay = document.getElementById('securityQuestionOverlay');
const securityQuestionForm = document.getElementById('securityQuestionForm');

const changePasswordOverlay = document.getElementById('changePasswordOverlay');
const changePasswordForm = document.getElementById('changePasswordForm');



const invalidName = document.getElementById('nameInvalid')
const invalidAnswer = document.getElementById('answerInvalid')
const invalidChange = document.getElementById('invalidChange')

const securityQuestionDisplay = document.getElementById('securityQuestionDisplay');

document.getElementById('forgotPasswordLink').addEventListener('click', function () {
    forgotPasswordOverlay.style.display = 'block';
});

document.getElementById('closeForgotPasswordOverlay').addEventListener('click', function () {
    forgotPasswordOverlay.style.display = 'none';
    forgotPasswordForm.reset();

});
document.getElementById('forgotPasswordForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    const name = document.getElementById('username').value;
    try {
        const response = await fetch('/api/users/search', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name })
        });
        const data = await response.json();
        if (data.result) {
            const response = await fetch('/api/users/getSecurityQuestion', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name })
            });
            const questionData = await response.json();
            if (questionData.question) {
                securityQuestionDisplay.textContent = questionData.question.split(':')[0];

                forgotPasswordOverlay.style.display = 'none';
                securityQuestionOverlay.style.display = 'block';
                securityQuestionOverlay.addEventListener('submit', async function (event) {
                    event.preventDefault();
                    await checkSecurityAnswer(name);
                });
            }
            else {
                animate_error(invalidName, questionData.feedback);
            }
        } else {
            animate_error(invalidName, data.feedback || "User not found");
        }
    }
    catch (error) {
        console.error('There has been a problem:', error);
    };
});

document.getElementById('closeSecurityQuestionOverlay').addEventListener('click', function () {
    securityQuestionOverlay.style.display = 'none';
    forgotPasswordOverlay.style.display = 'block';
    securityQuestionForm.reset();
});

function debounce(func, delay) {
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
const debouncedCheckForm = debounce(checkform, 300);
changePasswordForm.addEventListener('input', function (event) {
    //if (event.target.id === "currentPassword") return;
    debouncedCheckForm()
});

async function checkSecurityAnswer(name) {
    const userAnswer = document.getElementById('securityQuestionAnswer').value.trim().toLowerCase();
    console.log(userAnswer)
    try {
        const response = await fetch('/api/users/verifySecurityQuestion', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userAnswer, name })
        });
        const data = await response.json();
        if (data.result === 'success') {
            forgotPasswordOverlay.style.display = 'none';
            securityQuestionOverlay.style.display = 'none';
            changePasswordOverlay.style.display = 'block';
            changePassword(name);
        } else {
            animate_error(invalidAnswer, data.result);
        }
    } catch (error) {
        console.error('There has been a problem with your fetch operation:', error);
    };
}


function changePassword(name) {
    changePasswordForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!checkform(true)) {
            return;//Client-side validation
        }
        const form = new FormData(event.target);
        const data = Object.fromEntries(form.entries());
        data.name = name;
        fetch('/api/users/resetPassword', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        }).then(response => {
            if (response.ok) {
                // Delete token from IndexedDB
                    // Redirect to login page after deleting the token
                forgotPasswordOverlay.style.display = 'none';
                securityQuestionOverlay.style.display = 'none';
                changePasswordOverlay.style.display = 'none';
                forgotPasswordForm.reset();
                securityQuestionForm.reset();
                changePasswordForm.reset();
            } else {
                response.json().then(response => {
                    animate_error(invalidChange, response.feedback)
                });
            }
        })
            .catch(error => {
                console.error("Error during logout: ", error);
            });
    });
}

document.getElementById('closePasswordOverlay').addEventListener('click', function () {
    securityQuestionOverlay.style.display = 'block';
    changePasswordOverlay.style.display = 'none';
    securityQuestionForm.reset();
    changePasswordForm.reset();
});



    function checkform(bypass = false) {
        const formData = new FormData(document.getElementById('changePasswordForm'));
        const untrimmed_newPassword = formData.get('newPassword');
        const newPassword = untrimmed_newPassword.trim();
        const confirmNewPassword = formData.get('confirmNewPassword').trim();
        let errors = [];
        //if-else because we don't want to show both errors at the same time
        if (newPassword.length > 0 || bypass) {
            if (newPassword.length < 8 || newPassword.length > 32) errors.push("Password must contain 8-32 characters");
            if (!/[A-Z]/.test(newPassword)) errors.push("Atleast 1 Uppercase letter");
            if (!/[a-z]/.test(newPassword)) errors.push("Atleast 1 Lowercase letter");
            if (!/[0-9]/.test(newPassword)) errors.push("Atleast 1 Number");
            if (!/[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(newPassword)) errors.push("Atleast 1 Special character");
        }
        if (untrimmed_newPassword !== newPassword) errors.push("Leading and trailing are not allowed")
        else if (errors.length == 0 && confirmNewPassword !== newPassword && (confirmNewPassword.length > 0 || bypass)) errors.push("Passwords do not match")
        if (errors.length && newPassword.length > 0) {
            invalidChange.innerHTML = errors.join("<br>");
            animate_error(invalidChange)
            return false;//Invalid
        }
        else {
            if (!bypass) invalidChange.classList.remove('visible')
            return true;//Valid submission
        }
    }