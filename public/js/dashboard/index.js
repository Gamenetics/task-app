async function loadDashboardData() {
    await loadTasksSummary();
    await loadRecentActivity();
}

async function loadTasksSummary() {
    const tasksContainer = document.getElementById('tasks-summary');
    try {
        const response = await fetch('/api/tasks/summary');
        const data = await response.json();
        tasksContainer.innerHTML = `
            <p>Total Tasks: ${data.total}</p>
            <p>Completed: ${data.completed}</p>
        `;
    } catch (error) {
        console.error('Error loading tasks summary:', error);
    }
}

async function loadRecentActivity() {
    const activityContainer = document.getElementById('recent-activity');
    try {
        const response = await fetch('/api/activity/recent');
        const activities = await response.json();
        activityContainer.innerHTML = activities
            .map(activity => `<div class="activity-item">${activity.description}</div>`)
            .join('');
    } catch (error) {
        console.error('Error loading recent activity:', error);
    }
}

async function initQuickNotes() {
    const notesArea = document.getElementById('quick-notes');
    const saveButton = document.getElementById('save-notes');
    
    // Load saved notes
    const savedNotes = localStorage.getItem('quickNotes');
    if (savedNotes) {
        notesArea.value = savedNotes;
    }

    saveButton.addEventListener('click', () => {
        localStorage.setItem('quickNotes', notesArea.value);
        alert('Notes saved!');
    });
}

async function initQuickTaskForm() {
    const form = document.getElementById('quick-task-form');
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        /** try {
    await fetch('/createExpressTask', { method: 'POST' })
    await fetchTasks()
  } catch (error) {
    console.error('Error:', error);
  }
  return */
        const name = document.getElementById('quick-task-name').value;
        const description = document.getElementById('quick-task-description').value;
        
        try {
            const response = await fetch('/api/tasks', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, description }),
            });
            
            if (response.ok) {
                form.reset();
                await loadTasksSummary();
                await loadRecentActivity();
            }
        } catch (error) {
            console.error('Error creating task:', error);
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('tasksBtn').addEventListener('click', function() {
        window.location.href = '/tasks';
    });
    //loadDashboardData();
    //initQuickNotes();
    //initQuickTaskForm();
});
