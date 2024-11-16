import { createTaskListItem } from './create.js';
import { getTaskData } from '../db/index.js';
import {formatDate, sanitiseInput} from '../utils.js';
import { syncTasksWithDB, updateTaskFields,getAllTasks } from '../db/index.js';
export let selectedTaskId;//selected task ID
let taskModified = false;
const modifiedTaskIds = [];

export const taskNameElement = document.getElementById('task-details-name');
const taskList = document.getElementById('taskList');
async function displayTasks(tasks) {
  taskList.innerHTML = '';
  tasks.forEach(task => {
    const li = createTaskListItem(task);
    taskList.appendChild(li);
  });
}

// Fetch tasks when the page loads
async function fetchTasks() {
  try {
    const response = await fetch('/fetchTasks', { method: 'POST' });
    const tasks = await response.json();
    displayTasks(tasks.data);
    await syncTasksWithDB(tasks.data);
  } catch (error) {
    console.error('Error fetching tasks:', error);
  }
}

window.onload = fetchTasks;

document.getElementById('createExpressTask').addEventListener('click', async function (event) {
  event.preventDefault();
  try {
    await fetch('/createExpressTask', { method: 'POST' })
    await fetchTasks()
  } catch (error) {
    console.error('Error:', error);
  }
});

// Get the elements outside of the function

const taskDescriptionTextarea = document.getElementById('task-description');
const dueDateInput = document.getElementById('due-date');
const createDateElement = document.getElementById('create-date');
const statusSelect = document.getElementById('status');
const prioritySelect = document.getElementById('priority');

// Populate the Task Details Section with data from the selected task
async function handleTaskClick(event) {
  const widgetItem = event.target.closest('.widget-item');
  if (!widgetItem) return;
  if (!selectedTaskId) document.getElementById('task-details-overlay').style.display = 'none';
  const taskId = widgetItem.dataset.taskId;
  console.log(taskId)
  selectedTaskId = taskId
  const task = await getTaskData(taskId);
  console.log(task)
  if (task) {
    console.log(Object.entries(task).map(([key, value]) => `${key}: ${value}`).join(', '));
    taskNameElement.value = sanitiseInput(task.name);
    taskDescriptionTextarea.value = sanitiseInput(task.description);
    if (task.due_date) {
      dueDateInput.value = new Date(task.due_date).toISOString().slice(0, 10);
    } else dueDateInput.value = null
    createDateElement.textContent = `Created on ${formatDate(task.created_date)}`;
    statusSelect.value = task.status;
    prioritySelect.value = task.priority;
  }
}

const taskDetails = document.getElementById('task-details');
taskDetails.addEventListener('input', () => {
  if (!taskModified) taskModified = true;
  console.log("modified")
});
document.addEventListener('mousedown', async (event) => {
  if (!taskDetails.contains(event.target)) {
    // The click was outside of taskDetails, so trigger the blur event
    if (taskModified) {
      await saveTaskDetails();
      console.log("saving", selectedTaskId)
      // Save the task

      taskModified = false;
      modifiedTaskIds.push(selectedTaskId);
      
    }
    await handleTaskClick(event);
  }
});

// Define the saveTaskDetails function
async function saveTaskDetails() {
  // Get the task details from the input fields and textarea
  const updates = {};
  if (taskNameElement.value.trim() !== '') updates.name = sanitizeInput(taskNameElement.value.trim());
  if (taskDescriptionTextarea.value.trim() !== '') updates.description = sanitizeInput(taskDescriptionTextarea.value.trim());
  if (dueDateInput.value) updates.due_date = new Date(dueDateInput.value).toISOString();
  if (statusSelect.value !== '') updates.status = parseInt(statusSelect.value, 10);
  if (prioritySelect.value !== '') updates.priority = parseInt(prioritySelect.value, 10);
  if (Object.keys(updates).length > 0) {
    await updateTaskFields(selectedTaskId, updates);
    await displayTasks(await getAllTasks());
    try {
      // Make a POST request to the server
      await fetch('/api/updateTask', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(
          {
            updates,
            taskId:selectedTaskId
          }
        )
      });
    } catch (error) {
      console.error('Error saving task:', error);
    }
  }
  console.log(`Saving task ${selectedTaskId}:${updates}`);
}

window.addEventListener('beforeunload', function (event) {
  if (taskModified) {
    event.preventDefault();
    return 'You have unsaved changes. Are you sure you want to leave this page?';
  }
});