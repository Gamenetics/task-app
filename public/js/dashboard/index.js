import { createNotificationItem } from './create.js';
import { getAllTasks } from '../db/index.js';

const notificationsContainerEl = document.getElementById('notification-container');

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
    const fragment = document.createDocumentFragment();
    notificationsContainerEl.innerHTML = '';
    notifications.forEach(notification => {
        const notificationItem = createNotificationItem(notification)
        fragment.appendChild(notificationItem);
    });
    notificationsContainerEl.appendChild(fragment);
}

async function loadTaskMetrics() {
    try {
        const tasks = await getAllTasks();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Include all tasks except cancelled ones
        const activeTasks = tasks.filter(task => task.status !== 4);
        
        const totalTasks = activeTasks.length;
        const completedTasks = activeTasks.filter(task => task.status === 3).length; // status 3 = completed
        const overdueTasks = activeTasks.filter(task => {
            // Skip completed, cancelled, and on-hold tasks
            if (!task.due_date || task.status === 2 || task.status === 3 || task.status === 4) return false;
            const dueDate = new Date(task.due_date);
            return dueDate < today;
        }).length;
        const dueTodayTasks = activeTasks.filter(task => {
            // Skip completed, cancelled, and on-hold tasks
            if (!task.due_date || task.status === 2 || task.status === 3 || task.status === 4) return false;
            const dueDate = new Date(task.due_date);
            dueDate.setHours(0, 0, 0, 0);
            return dueDate.getTime() === today.getTime();
        }).length;

        document.getElementById('total-tasks').textContent = totalTasks;
        document.getElementById('completed-tasks').textContent = completedTasks;
        document.getElementById('overdue-tasks').textContent = overdueTasks;
        document.getElementById('due-today').textContent = dueTodayTasks;
    } catch (error) {
        console.error('Error loading task metrics:', error);
        ['total-tasks', 'completed-tasks', 'overdue-tasks', 'due-today'].forEach(id => {
            document.getElementById(id).textContent = 'N/A';
        });
        document.getElementById('viewAllBtn').textContent = 'View All';
    }
}

async function initializePage() {
    try {
        document.getElementById('dashboard-content')?.classList.add('loading');
        await fetchNotifications();
        await loadTaskMetrics();
    } catch (error) {
        throw error;
    } finally {
        document.getElementById('dashboard-content')?.classList.remove('loading');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('tasksBtn').addEventListener('click', function() {
        window.location.href = '/tasks';
    });
    document.getElementById('viewAllBtn').addEventListener('click', function() {
        window.location.href = '/tasks';
    });
    initializePage().catch(error => {
        console.error('Failed to initialize:', error);
    });
});
