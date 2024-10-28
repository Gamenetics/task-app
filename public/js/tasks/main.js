
// Fetch tasks when the page loads
window.onload = getTasks;

async function getTasks() {
    console.log("getting tasks")
    try {
        const response = await fetch('/get_tasks', {
            method: 'POST', // Specify the method as POST
            headers: {
                'Content-Type': 'application/json', // Set the content type if you're sending JSON
            },
            // Optionally include body if needed (for some APIs)
        }); // Adjust this URL based on your API
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const result = await response.json();
        displayTasks(result.data);
    } catch (error) {
        console.error('Error fetching tasks:', error);
    }
}

// Function to display tasks in the task list
function displayTasks(tasks) {
    const taskList = document.getElementById('taskList');
    taskList.innerHTML = ''; // Clear existing tasks
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.classList.add('widget-item');
        li.textContent = task.name; // Assuming each task has a 'name' property
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'X';
        deleteBtn.classList.add('widget-delete');
        deleteBtn.addEventListener('click', async function () {
            try {
                const response = await fetch(`/delete_task/${task.id}`, {
                    method: 'DELETE',
                });
    
                if (response.ok) {
                    // If the deletion is successful, remove the list item
                    taskList.removeChild(li);
                    console.log(`Task ${task.id} deleted successfully`);
                } else {
                    console.error('Failed to delete task:', response.statusText);
                }
            } catch (error) {
                console.error('Error:', error);
            }
        });


        li.appendChild(deleteBtn);
        taskList.appendChild(li);
    });
}

document.getElementById('create_expresstask').addEventListener('click', async function (e) {
    e.preventDefault();
    console.log("creating task")
    try {
        await fetch('/create_expresstask', {
            method: 'POST',
            // No need to set Content-Type if there's no body
        })
        await getTasks()
    } catch (error) {
        console.error('Error:', error);
    }
});

document.getElementById('taskForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const taskInput = document.getElementById('taskInput');
    const taskText = taskInput.value;

    if (taskText) {
        addTask(taskText);
        taskInput.value = ''; // Clear input after adding the task
    }
});

function addTask(task) {
    const taskList = document.getElementById('taskList');
    const li = document.createElement('li');
    li.classList.add('widget-item');
    li.textContent = task;

    // Optional: Add a delete button for each task
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'X';
    deleteBtn.classList.add('widget-delete');
    deleteBtn.addEventListener('click', function () {
        taskList.removeChild(li);
    })
    li.appendChild(deleteBtn);
    taskList.appendChild(li);
}