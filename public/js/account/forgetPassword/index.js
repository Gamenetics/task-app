import { animate_error } from "../../utils.js";

const forgotPasswordOverlay = document.getElementById('forgotPasswordOverlay');
const securityQuestionOverlay = document.getElementById('securityQuestionOverlay');
const changePasswordOverlay = document.getElementById('changePasswordOverlay');

const invalidName = document.getElementById('nameInvalid')
const invalidAnswer = document.getElementById('answerInvalid')

const securityQuestionDisplay = document.getElementById('securityQuestion');

document.getElementById('forgotPasswordLink').addEventListener('click', function () {
    forgotPasswordOverlay.style.display = 'block';
});

document.getElementById('closeForgotPasswordOverlay').addEventListener('click', function () {
    forgotPasswordOverlay.style.display = 'none';
    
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
        console.log(data)
        if (data.result) {
            const response = await fetch('/api/getSecurityQuestion');
            if (data.question) {
                const questionData = await response.json();
                console.log(questionData)
                securityQuestionDisplay.textContent = questionData.question.split(':')[0];

                forgotPasswordOverlay.style.display = 'none';
                securityQuestionOverlay.style.display = 'block';
            }
            else {
                animate_error(invalidName, "No security question set, contact support");}
        } else {
            animate_error(invalidName, data.feedback || "User not found");
        }
    }
    catch (error) {
        console.error('There has been a problem with your fetch operation:', error);
    };
});

document.getElementById('closeSecurityQuestionOverlay').addEventListener('click', function () {
    securityQuestionOverlay.style.display = 'none';
    forgotPasswordOverlay.style.display = 'block';
});

securityQuestionOverlay.addEventListener('submit', async function (event) {
    event.preventDefault();
    const userAnswer = document.getElementById('securityQuestionAnswer').value;
    try {
        const response = await fetch('/api/verifySecurityQuestion', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userAnswer })
        });
        const data = await response.json();
        if (data.result === 'success') {
            forgotPasswordOverlay.style.display = 'none';
            securityQuestionOverlay.style.display = 'none';
            changePasswordOverlay.style.display = 'none';
        } else {
            animate_error(invalidAnswer, data.result);
        }
    } catch (error) {
        console.error('There has been a problem with your fetch operation:', error);
    };
});

changePasswordOverlay.addEventListener('submit', async function (event) {
    event.preventDefault();
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;
    if (newPassword === confirmNewPassword) {
        try {
            const response = await fetch('/api/updatePassword', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ newPassword })
            });
            const data = await response.json();
            if (data.message === 'success') {
                changePasswordOverlay.style.display = 'none';
            } else {
                animate_error(answerInvalid, data.message);
            }
        } catch (error) {
            console.error('There has been a problem with your fetch operation:', error.message);
        };
    } else {
        animate_error(answerInvalid, 'Passwords do not match');
    }
});

document.getElementById('closePasswordOverlay').addEventListener('click', function () {
    forgotPasswordOverlay.style.display = 'none';
    securityQuestionOverlay.style.display = 'none';
    changePasswordOverlay.style.display = 'none';
});