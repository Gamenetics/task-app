import { safeFetch } from '../networkManager.js';
import { toast } from '../toastManager.js';
export async function deleteTask(taskId, taskElement) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
        const response = await safeFetch(`/api/tasks/${taskId}`, {
            method: 'DELETE',
        });
        taskElement.parentNode.remove();
        toast.success('Task deleted!');
    } catch (error) {
        console.error('Error:', error);
        toast.error(error.isOffline ? 'Currently Offline, READ-ONLY':'Failed to delete task');
    }
}