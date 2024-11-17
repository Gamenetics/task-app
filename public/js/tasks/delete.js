export async function deleteTask(taskId, taskElement) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
        const response = await fetch(`/deleteTask/${taskId}`, {
            method: 'DELETE',
        });

        if (!response.ok) throw new Error('Failed to delete task');
        
        taskElement.parentNode.remove();
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to delete task. Please try again.');
    }
}