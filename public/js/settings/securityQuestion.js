import { animate_error, safeFetch } from '../utils.js';
import { toast } from '../toastManager.js';

export function initialiseSecurityQuestion() {
    // Get elements
    const securityQuestionEditor = document.getElementById('securityQuestionEditor');
    const invalidSecurityQuestion = document.getElementById('invalidSecurityQuestion');

    // Show editor on button click
    document.getElementById('securityQuestionButton').addEventListener('click', () => {
        securityQuestionEditor.style.display = 'block';
    });

    // Hide editor on close button click
    document.getElementById('closeSecurityQuestionEditor').addEventListener('click', () => {
        securityQuestionEditor.style.display = 'none';
    });

    // Handle form submission
    securityQuestionEditor.addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.target;
        const question = form.securityQuestion.value;
        const answer = form.securityAnswer.value.trim().toLowerCase();
        
        // Validate answer
        if (answer.length < 1) {
            return animate_error(invalidSecurityQuestion, "Answer cannot be empty");
        } else if (!/[a-zA-Z0-9 ]+/.test(answer)) {
            return animate_error(invalidSecurityQuestion, "Answer can only contain letters and numbers");
        }

        const data = `${question}:${answer}`;
        try {
            // Save security question
            await safeFetch('/api/users/securityQuestion', {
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
            if (error.isOffline) return toast.error('Changes disabled while offline');
            return animate_error(invalidSecurityQuestion, error.feedback);
        }
    });
}
