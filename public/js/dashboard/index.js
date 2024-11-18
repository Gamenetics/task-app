import { createNotificationItem } from './create.js';

const notificationsContainerEl = document.getElementById('notification-container');

async function loadDashboardData() {
    await loadTasksSummary();
    await loadRecentActivity();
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

async function fetchNotifications() {
    try {
        const notifications=[]
        notifications.push({
            icon: '📢',
            title: 'Welcome to TaskSync!',
            text: 'Start by creating your first task',
            action: "tasks"
        });
        const response = await fetch('/api/hasSecurityQuestion', {
            credentials: 'include' // This ensures cookies are sent with the request
        });
        if (!response.ok) {
            console.log("failed to fetch has security question")
        }
        const { hasSecurityQuestion } = await response.json();
        if (!hasSecurityQuestion) {
            notifications.push({
                icon: '⚠️',
                title: 'Set Up Account Recovery',
                text: 'Protect your account by setting up a security question in your account settings.',
                action: "setting"
            });
        }
        notifications.push({
            icon: '🙉',
            title: 'COMING SOON',
            text: 'I don\'t know',
            action: "click"
        });
        displayNotifications(notifications);
    } catch (error) {
        console.error('Error fetching notifications:', error);
        displayNotifications([{
            icon: '❌',
            title: 'Error',
            text: 'Failed to load notifications',
            action: "click"
        }]);
    }
}

function displayNotifications(notifications) {  
    notificationsContainerEl.innerHTML = '';
    notifications.forEach(notification => {
        const notificationItem = createNotificationItem(notification)
        notificationsContainerEl.appendChild(notificationItem);
    });
}

async function initializePage() {
    try {
        // Show loading state
        document.getElementById('dashboard-content')?.classList.add('loading');
        
        await fetchNotifications();
    } catch (error) {
        throw error; // Propagate to main error handler
    } finally {
        // Remove loading state
        document.getElementById('dashboard-content')?.classList.remove('loading');
    }
  }

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('tasksBtn').addEventListener('click', function() {
        window.location.href = '/tasks';
    });
    initializePage().catch(error => {
        console.error('Failed to initialize:', error);
    });
});
