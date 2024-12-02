import { createNotificationItem } from './create.js';
import { safeFetch } from '../utils.js';
import { getAllTasks } from '../db/index.js';

// Get reference to the notifications container element
const notificationsContainerEl = document.getElementById('notification-container');

// Define static notification content for update log
const updateLog = {
    icon: '📋',
    title: 'Update Log',
    text: "• Offline Mode: You can now use the app offline! While offline, the app is in view-only mode, allowing you to see your tasks.\n\n• Improved error handling: Clearer notifications\n\n• Bug fixes",
    action: "click"
}

// Define static notification content for known bugs
const KnownBugs = {
    icon: '🐞',
    title: 'Known bugs',
    text: `• Invalid Date Notifier: If you try to save a task with an invalid due date (e.g., 31/2), the change won't be saved (intended). In some cases, you may not receive a notification about this.\n\n• Connection Restore Issue: When going offline, the "Connection Restored" notification doesn’t appear when coming back online for the first time.`,
    action: "click"
}

/**
 * Fetches and prepares notifications to display
 * Includes welcome message, security warnings, update log, and known bugs
 * Falls back to offline mode if fetch fails
 */
async function fetchNotifications() {
    const notifications = []
    try {
        notifications.push({
            icon: '📢',
            title: 'Welcome to TaskSync!',
            text: 'Start by creating your first task',
            action: "tasks"
        });//, {credentials: 'include' // This ensures cookies are sent with the request}
        const response = await safeFetch('/api/users/hasSecurityQuestion');
        const { hasSecurityQuestion, isDefault } = await response.json();
        if (!hasSecurityQuestion) {
            notifications.push({
                icon: '⚠️',
                title: 'Set Up Account Recovery',
                text: 'Protect your account by setting up a security question in your account settings.',
                action: "setting"
            });
        } else if (isDefault) {
            notifications.push({
                icon: '⚠️',
                title: 'Security Warning',
                text: "You're currently using the default security question. For better security, please update it in your settings.",
                action: "setting"
            });
        }
        notifications.push(updateLog);
        notifications.push(KnownBugs);
        displayNotifications(notifications);
    } catch (error) {
        if (!error.isOffline) console.error('Error:', error);
        notifications.push({
            icon: '❌',
            title: 'You are offline',
            text: 'Failed to load some notifications',
            action: "click"
        })
        notifications.push(updateLog);
        notifications.push(KnownBugs);
        displayNotifications(notifications);
    }
}

/**
 * Renders notification items to the DOM
 * @param {Array} notifications - Array of notification objects to display
 */
function displayNotifications(notifications) {
    const fragment = document.createDocumentFragment();
    notificationsContainerEl.innerHTML = '';
    notifications.forEach(notification => {
        const notificationItem = createNotificationItem(notification)
        fragment.appendChild(notificationItem);
    });
    notificationsContainerEl.appendChild(fragment);
}

/**
 * Calculates and displays task metrics
 * Shows total, completed, overdue, and due today tasks
 * Filters out cancelled tasks and handles date comparisons
 */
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

/**
 * Initialises the dashboard page
 * Shows loading state while fetching data
 */
async function initialisePage() {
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

// Set up event listeners when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('tasksBtn').addEventListener('click', function () {
        window.location.href = '/tasks';
    });
    document.getElementById('viewAllBtn').addEventListener('click', function () {
        window.location.href = '/tasks';
    });
    initialisePage().catch(error => {
        console.error('Failed to initialise:', error);
    });
});
