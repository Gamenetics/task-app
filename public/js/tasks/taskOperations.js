
import { storeOfflineAction, getPendingActions } from '../indexedDB.js';

export async function createTask(taskData) {
    if (!navigator.onLine) {
        // Store task creation for later
        await storeOfflineAction('pendingTasks', {
            type: 'create',
            data: taskData
        });
        // Update UI optimistically
        return { id: 'temp_' + Date.now(), ...taskData };
    }

    try {
        const response = await fetch('/createExpressTask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(taskData)
        });
        if (!response.ok) throw new Error('Network response was not ok');
        return await response.json();
    } catch (error) {
        console.error('Error creating task:', error);
        // If request fails, store for later
        await storeOfflineAction('pendingTasks', {
            type: 'create',
            data: taskData
        });
        throw error;
    }
}

export async function updateTask(taskId, updates) {
    if (!navigator.onLine) {
        // Store update for later
        await storeOfflineAction('pendingUpdates', {
            type: 'update',
            taskId,
            updates
        });
        return;
    }
    // ... existing update logic ...
}

// Add to offline-handler.js
async function syncOfflineData() {
    if (!navigator.onLine) return;
    
    try {
        // Sync pending tasks
        const pendingTasks = await getPendingActions('pendingTasks');
        for (const task of pendingTasks) {
            if (task.data.type === 'create') {
                await createTask(task.data.data);
            }
        }

        // Sync pending updates
        const pendingUpdates = await getPendingActions('pendingUpdates');
        for (const update of pendingUpdates) {
            await updateTask(update.taskId, update.updates);
        }

    } catch (error) {
        console.error('Error syncing offline data:', error);
    }
}