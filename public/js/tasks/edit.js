export async function makeTaskNameEditable(task, taskName) {
    const textarea = document.createElement('textarea');
    textarea.value = taskName.textContent;
    textarea.classList.add('editable-textarea');

    textarea.addEventListener('blur', async () => {
        const newTaskName = textarea.value.trim();
        if (newTaskName === '') return taskName.textContent = task.name;
        try {
            await fetch(`/updateTask/${task.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: newTaskName }),
            });

            taskName.textContent = newTaskName;
        } catch (error) {
            console.error('Error:', error);
        }
        textarea.replaceWith(taskName);
    });

    taskName.replaceWith(textarea);
    textarea.focus();
}