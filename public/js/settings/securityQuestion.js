import { animate_error,checkOnlineStatus } from '../utils.js';
import { safeFetch } from '../networkManager.js';
import { toast } from '../toastManager.js';

export function initializeSecurityQuestion() {
    const securityQuestionEditor = document.getElementById('securityQuestionEditor');
    const invalidSecurityQuestion = document.getElementById('invalidSecurityQuestion');

    document.getElementById('securityQuestionButton').addEventListener('click', () => {
        if (!checkOnlineStatus()) return;
        
        securityQuestionEditor.style.display = 'block';
    });

    document.getElementById('closeSecurityQuestionEditor').addEventListener('click', () => {
        securityQuestionEditor.style.display = 'none';
    });

    securityQuestionEditor.addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.target;
        const question = form.securityQuestion.value;
        const answer = form.securityAnswer.value.trim().toLowerCase();
        
        if (answer.length < 1) {
            return animate_error(invalidSecurityQuestion, "Answer cannot be empty");
        }
        else if (!/[a-zA-Z0-9 ]+/.test(answer)) {
            return animate_error(invalidSecurityQuestion, "Answer can only contain letters and numbers");
        }

        const data = `${question}:${answer}`;
        try {
            const response = await safeFetch('/api/users/securityQuestion', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ data })
            });
            toast.success('Security question added!');
            securityQuestionEditor.style.display = 'none';
        } catch (error) {
            console.error(error);
            if (error.isOffline ) return toast.error('Currently Offline, READ-ONLY');
            const responseData = await response.json();
            return animate_error(invalidSecurityQuestion, responseData.feedback);
        }
    });
}
