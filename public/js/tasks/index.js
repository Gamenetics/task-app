import { createTaskListItem } from './create.js';
import { getTaskData } from '../db/index.js';
import { syncTasksWithDB } from '../db/index.js';
async function displayTasks(tasks) {
    const taskList = document.getElementById('taskList');
    taskList.innerHTML = '';
    tasks.forEach(task => {
        const li = createTaskListItem(task);
        taskList.appendChild(li);
      });
}

// Fetch tasks when the page loads
async function fetchTasks() {
    console.log("getting tasks")
    try {
        const response = await fetch('/fetchTasks', { method: 'POST' });
        const tasks = await response.json();
        displayTasks(tasks.data);
        await syncTasksWithDB(tasks.data);
    } catch (error) {
        console.error('Error fetching tasks:', error);
    }
}
/**
 * async function fetchTasks() {
  console.log("getting tasks")
  try {
    const response = await fetch('/fetchTasks', { method: 'POST' });
    const tasks = await response.json();
    const taskList = document.getElementById('taskList');
    taskList.innerHTML = '';

    // Iterate through the tasks received from the server
    tasks.data.forEach((task) => {
      // Check if the task is already in the table
      const existingTask = document.getElementById(`task-${task.id}`);
      if (existingTask) {
        // Update the existing task in the table
        existingTask.textContent = task.title;
      } else {
        // Add the new task to the table
        const li = createTaskListItem(task);
        li.dataset.taskId = task.id;
        taskList.appendChild(li);
      }
    });
  } catch (error) {
    console.error('Error fetching tasks:', error);
  }
}
 */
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

// Get the task list element
const taskList = document.getElementById('taskList');

// Attach the click event handler to the task list items
taskList.addEventListener('click', async (event) => {
    await handleTaskClick(event);
});

// Populate the Task Details Section with data from the selected task
async function handleTaskClick(event) {
    const widgetItem = event.target.closest('.widget-item');
    if (!widgetItem) return;
    const taskId = widgetItem.dataset.taskId;
    const task = await getTaskData(taskId);
    console.log(task)
    if (task) {
      console.log(Object.entries(task).map(([key, value]) => `${key}: ${value}`).join(', '));
      document.getElementById('taskName').textContent = task.name;
      document.getElementById('taskDescription').value = task.description;
      if (task.due_date) {
        document.getElementById('dueDate').value = new Date(task.due_date).toISOString().slice(0, 10);
      }
      document.getElementById('createDate').textContent = formatDate(task.created_date);
      document.getElementById('status').value = task.status;
      document.getElementById('priority').value = task.priority;
    }
  }
  function formatDate(dateString) {
    const date = new Date(dateString);
    const options = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
    };
    return new Intl.DateTimeFormat('en-US', options).format(date);
  }