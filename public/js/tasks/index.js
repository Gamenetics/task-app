import { createTaskListItem } from './create.js';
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
        displayTasks((await response.json()).data);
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