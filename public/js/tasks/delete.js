import { toast } from '../toastManager.js';
export async function deleteTask(taskId, taskElement) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
        const response = await fetch(`/deleteTask/${taskId}`, {
            method: 'DELETE',
        });

        if (!response.ok)  toast.error('Failed to delete task');
        
        taskElement.parentNode.remove();
        toast.success('Task deleted!');
    } catch (error) {
        console.error('Error:', error);
        toast.error('Failed to delete task');
    }
}