export async function deleteTask(taskId,taskElement) {
    try {
        await fetch(`/deleteTask/${taskId}`, {
            method: 'DELETE',
        });

        taskElement.parentNode.remove();
        console.log('Task deleted successfully!');
    } catch (error) {
        console.error('Error:', error);
    }
}