import { safeFetch } from '../utils.js';
import { deleteTaskFromDB } from '../db/index.js';
import { toast } from '../toastManager.js';
export async function deleteTask(taskId, taskElement) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
        await safeFetch(`/api/tasks/${taskId}`, {
            method: 'DELETE',
        });
        deleteTaskFromDB(taskId);
        taskElement.parentNode.remove();
        toast.success('Task deleted!');
    } catch (error) {
        console.error('Error:', error);
        toast.error(error.isOffline ? 'Changes disabled while offline':'Failed to delete task');
    }
}