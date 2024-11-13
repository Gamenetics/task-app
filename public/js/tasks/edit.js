export async function makeTaskNameEditable(task, taskName) {
    const textarea = document.createElement('textarea');
    textarea.value = taskName.textContent;
    textarea.classList.add('editable-textarea');

    textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault(); // Prevent the newline
          return textarea.blur();
          // Finish editing the field
          // You can add code here to handle the field being finished
        }
        const maxLength = 50; // Set the maximum length
        const currentLength = textarea.value.length;
      
        if (currentLength >= maxLength) {
            textarea.value = textarea.value.substring(0, maxLength);
          e.preventDefault(); // Prevent the user from typing more characters
        }
      });
    textarea.addEventListener('blur', async () => {//on loss of focus (click away)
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