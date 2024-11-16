import { makeTaskNameEditable } from './edit.js';
import { deleteTask } from './delete.js';
import { updateTaskFields } from '../db/index.js';
import { selectedTaskId,taskNameElement } from './index.js';
import { sanitiseInput } from '../utils.js';

export function createTaskListItem(task) {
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
    const taskName = document.createElement('textarea');
    taskName.value = sanitiseInput(task.name);
    taskName.classList.add('task-name');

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
        console.log("changing")
        const newTaskName = sanitiseInput(taskName.value);
        if (newTaskName === '') return taskName.value = task.name;
        else if (task.id === parseInt(selectedTaskId)) taskNameElement.value = newTaskName; 
        try {
            // Update the task name in the local DB
            await updateTaskFields(task.id, { name: newTaskName });
            // Update the task list using local data
            //const tasks = await getTasksFromLocalDB();
           // displayTasks(tasks);

            await fetch(`/updateTaskName/${task.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: newTaskName }),
            });

            taskName.value = newTaskName;
        } catch (error) {
            console.error('Error:', error);
        }
    });

    return taskName;
}

function createDeleteButton(task) {
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'X';
    deleteBtn.classList.add('widget-delete');

    deleteBtn.addEventListener('click', async () => {
        deleteTask(task.id, deleteBtn)
    });

    return deleteBtn;
}

function createTaskDetails(task) {
    const taskDetails = document.createElement('div');
    taskDetails.classList.add('task-attribute');

    const priorityMap = {
        0: "No Priority",
        1: "Low",
        2: "Medium",
        3: "High"
    };

    const statusMap = {
        0: "Pending",
        1: "In Progress",
        2: "On Hold",
        3: "Completed",
        4: "Cancelled"
    };

    const priority = document.createElement('div');
    priority.textContent = "Priority: " + (priorityMap[task.priority] || "Unknown");
    taskDetails.appendChild(priority);

    const status = document.createElement('div');
    status.textContent = "Status: " + (statusMap[task.status] || "Unknown");
    taskDetails.appendChild(status);
    
    if (task.due_date) {
        const dueDate = document.createElement('div');
        dueDate.textContent = "Due Date: " + new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: '2-digit' }).format(new Date(task.due_date));
        taskDetails.appendChild(dueDate);
    }
    return taskDetails;
}
