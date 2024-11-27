import { deleteTask } from './delete.js';
import { updateTaskFields } from '../db/index.js';
import { selectedTaskId } from './index.js';
import { sanitiseInput } from '../utils.js';
import { safeFetch } from '../networkManager.js';
import { toast } from '../toastManager.js';

export function createTaskListItem(task) {
    if (!task || !task.id) throw new Error('Invalid task data');

    const li = document.createElement('li');
    li.classList.add('widget-item');
    li.dataset.taskId = task.id;

    const taskName = createTaskName(task);
    const deleteBtn = createDeleteButton(task);
    const taskDetails = createTaskDetails(task);

    li.appendChild(taskName);
    li.appendChild(deleteBtn);
    li.appendChild(taskDetails);

    return li;
}

function createTaskName(task) {
    const taskNameContainer = document.createElement('div');
    taskNameContainer.classList.add('task-name-container');

    const pencilIcon = document.createElement('span');
    pencilIcon.innerHTML = '✏️';
    pencilIcon.classList.add('edit-icon');
    
    const taskName = document.createElement('textarea');
    taskName.value = sanitiseInput(task.name);
    taskName.classList.add('task-name');

    taskNameContainer.appendChild(pencilIcon);
    taskNameContainer.appendChild(taskName);

    let isUpdating = false;

    taskName.addEventListener('keydown', (e) => {
        const maxLength = 35;
        const currentLength = taskName.value.length;
        if (e.key === 'Enter') {
            e.preventDefault();
            taskName.blur();
        }
        if (currentLength >= maxLength && e.key !== 'Backspace') {
            taskName.value = taskName.value.substring(0, maxLength);
            e.preventDefault();
        }
    });

    taskName.addEventListener('change', async () => {
        if (isUpdating) return;

        try {
            isUpdating = true;

            const newTaskName = sanitiseInput(taskName.value);
            if (!newTaskName) {
                taskName.value = task.name;
                return;
            }

            // Update local DB first
            await updateTaskFields(task.id, { name: newTaskName });

            // Then sync with server
            await safeFetch(`/api/tasks/name/${task.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newTaskName }),
            });
            toast.success('Task name updated!');
            if (task.id === parseInt(selectedTaskId)) {
                document.getElementById('task-details-name').value = newTaskName;
            }
        } catch (error) {
            console.error('Error:', error);
            taskName.value = task.name; // Revert on failure
            toast.error(error.isOffline ? 'Currently Offline, READ-ONLY':'Failed to update task name');
        } finally {
            isUpdating = false;
        }
    });

    return taskNameContainer;
}

function createDeleteButton(task) {
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'X';
    deleteBtn.classList.add('widget-delete');
    
    // Change to mousedown to handle the event first
    deleteBtn.addEventListener('mousedown', async (e) => {
        
        e.preventDefault();  // Prevent default mousedown behavior
        await deleteTask(task.id, e.currentTarget);
    });

    return deleteBtn;
}

function createTaskDetails(task) {
    const taskDetails = document.createElement('div');
    taskDetails.classList.add('task-attribute');

    const priorityMap = {
        0:[ "No Priority",""],//Default colour
        1:["Low","#4CAF50"],
        2:["Medium","FFA726"],
        3:["High","#f44336"]
    };

    const statusMap = {
        0: ["Pending",""],//Default colour
        1: ["In Progress","#29B6F6"],
        2: ["On Hold","#FFA726"],
        3: ["Completed","#66BB6A"],
        4: ["Cancelled","#EF5350"]
    };

    const priority = document.createElement('div');
    priority.style.color = priorityMap[task.priority][1];
    priority.textContent = "Priority: " + (priorityMap[task.priority][0] || "N/A");
    taskDetails.appendChild(priority);

    const status = document.createElement('div');
    status.style.color = statusMap[task.status][1];
    status.textContent = "Status: " + (statusMap[task.status][0] || "N/A");
    taskDetails.appendChild(status);
    
    if (task.due_date) {
        const dueDate = document.createElement('div');
        dueDate.textContent = "Due Date: " + new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: '2-digit' }).format(new Date(task.due_date));
        taskDetails.appendChild(dueDate);
    }

    // Add creation date
    if (task.created_date) {
        const creationDate = document.createElement('div');
        creationDate.classList.add('creation-date');
        creationDate.textContent = "Created: " + new Intl.DateTimeFormat('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(task.created_date));
        taskDetails.appendChild(creationDate);
    }

    return taskDetails;
}
