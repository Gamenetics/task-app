export async function makeTaskNameEditable(task, taskName) {
    const input = document.createElement('input');
    input.type = 'text';
    input.value = taskName.textContent;
    input.classList.add('editable-textarea');

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          return input.blur();
        }
        const maxLength = 50;
        const currentLength = input.value.length;
      
        if (currentLength >= maxLength) {
            input.value = input.value.substring(0, maxLength);
            e.preventDefault();
        }
    });

    input.addEventListener('blur', async () => {
        const newTaskName = input.value.trim();
        if (newTaskName === '') return taskName.textContent = task.name;
        try {
            await fetch(`/updateTaskName/${task.id}`, {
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
        input.replaceWith(taskName);
    });

    taskName.replaceWith(input);
    input.focus();
}
