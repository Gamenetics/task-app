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
    console.log("pressed")
    const name = document.getElementById('username').value;
    try {
        const response = await fetch('/api/searchName', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name })
        });
        const data = await response.json();
        if (data.result) {
            console.log("fetching questions")
            const response = await fetch('/api/getSecurityQuestion', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name })
            });
            const questionData = await response.json();
            if (questionData.question) {
                console.log(questionData)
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
        const response = await fetch('/api/verifySecurityQuestion', {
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
        console.log(!checkform(true))
        if (!checkform(true)) {
            return;//Client-side validation
        }
        const form = new FormData(event.target);
        const data = Object.fromEntries(form.entries());
        data.name = name;
        console.log("fetching")
        fetch('/api/ResetPassword', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        }).then(response => {
            console.log("logging out",response.ok)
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
        if (newPassword.length < 8 || newPassword.length > 32) errors.push("Password must be 8-32 characters");
        //if-else because we don't want to show both errors at the same time
        else {
            if (!/[A-Z]/.test(newPassword)) errors.push("Atleast 1 Uppercase letter");
            if (!/[a-z]/.test(newPassword)) errors.push("Atleast 1 Lowercase letter");
            if (!/[0-9]/.test(newPassword)) errors.push("Atleast 1 Number");
            if (!/[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(newPassword)) errors.push("Atleast 1 Special character");
        }
        if (untrimmed_newPassword !== newPassword) errors.push("Leading and trailing are not allowed")
        else if (errors.length == 0 && confirmNewPassword !== newPassword) errors.push("Passwords do not match")
        if (errors.length && newPassword.length > 0) {
            invalidChange.innerHTML = errors.join("<br>");
            animate_error(invalidChange)
            return false;//Invalid
        }
        else {
            if (!bypass) invalidChange.classList.remove('visible')
            console.log("removed", !bypass)
            return true;//Valid submission
        }
    }