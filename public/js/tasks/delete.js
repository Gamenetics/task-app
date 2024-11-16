export async function deleteTask(taskId, taskElement) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    const originalDisplay = taskElement.parentNode.style.display;
    taskElement.parentNode.style.opacity = '0.5'; // Visual feedback
    
    try {
        const response = await fetch(`/deleteTask/${taskId}`, {
            method: 'DELETE',
        });

        if (!response.ok) throw new Error('Failed to delete task');
        
        taskElement.parentNode.remove();
    } catch (error) {
        console.error('Error:', error);
        taskElement.parentNode.style.opacity = '1'; // Restore if failed
        alert('Failed to delete task. Please try again.');
    }
}