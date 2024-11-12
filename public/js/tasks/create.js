import { makeTaskNameEditable } from './edit.js';
import { deleteTask } from './delete.js';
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
    const taskName = document.createElement('span');
    taskName.textContent = task.name;
    taskName.classList.add('task-name');

    taskName.addEventListener('click', () => {
        makeTaskNameEditable(task, taskName);
      });

    return taskName;
}

function createDeleteButton(task) {
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'X';
    deleteBtn.classList.add('widget-delete');

    deleteBtn.addEventListener('click', async () => {
        deleteTask(task.id,deleteBtn)
    });

    return deleteBtn;
}

function createTaskDetails(task) {
    const taskDetails = document.createElement('div');
    taskDetails.classList.add('task-attribute');

    const priority = document.createElement('div');
    priority.textContent = "Priority: " + (task.priority === 0 ? "None" : task.priority === 1 ? "Low" : "High");
    taskDetails.appendChild(priority);

    const status = document.createElement('div');
    status.textContent = "Status: " + (task.status === 0 ? "Pending" : "Completed");
    taskDetails.appendChild(status);

    return taskDetails;
}
