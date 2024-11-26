import { createTaskListItem } from './create.js';
import { getTaskData } from '../db/index.js';
import { formatDate, sanitiseInput } from '../utils.js';
import { syncTasksWithDB, updateTaskFields, getAllTasks } from '../db/index.js';
import { storeLocalVersion, getModifiedTasks } from '../indexedDB.js';
import { toast } from '../toastManager.js';
export let selectedTaskId;//selected task ID
let taskModified = false;
const modifiedTaskIds = [];

// Initialize page elements
const taskNameElement = document.getElementById('task-details-name');
const taskList = document.getElementById('taskList');
const taskDetails = document.getElementById('task-details');
const taskDetailsOverlay = document.getElementById('task-details-overlay');
const taskDescriptionTextarea = document.getElementById('task-description');
const dueDateInput = document.getElementById('due-date');
const statusSelect = document.getElementById('status');
const prioritySelect = document.getElementById('priority');

const MAX_TASK_NAME_LENGTH = 30;
const MAX_TASK_DESCRIPTION_LENGTH = 150;

function addCharacterLimitListener(element, maxLength, errorMessage) {
  element.addEventListener('input', () => {
    if (element.value.length > maxLength) {
      element.value = element.value.slice(0, maxLength);
      toast.error(errorMessage,);
    }
  });
}

addCharacterLimitListener(taskNameElement, MAX_TASK_NAME_LENGTH, `Task name cannot exceed ${MAX_TASK_NAME_LENGTH} characters.`);
addCharacterLimitListener(taskDescriptionTextarea, MAX_TASK_DESCRIPTION_LENGTH, `Task description cannot exceed ${MAX_TASK_DESCRIPTION_LENGTH} characters.`);

document.addEventListener('DOMContentLoaded', () => {
  // Initialize with error handling
  initializePage().catch(error => {
    console.error('Failed to initialize:', error);
  });

  document.addEventListener('click', async function (event) {
    if (event.target.id === 'dashBoardBtn') {
      window.location.href = '/dashboard';
    } else if (event.target.id === 'createTask') {
      event.preventDefault();
      try {
        await fetch('/api/tasks/', { method: 'POST' });
        await fetchTasks();
      } catch (error) {
        console.error('Error:', error);
      }
    }
  });


  document.getElementById('taskSort').addEventListener('change', (e) => {
    currentSortOrder = e.target.value;
    getAllTasks().then(tasks => displayTasks(tasks));
  });
});

taskDetails.addEventListener('input', handleTaskModification);

document.addEventListener('mousedown', handleDocumentClick);
window.addEventListener('beforeunload', handleBeforeUnload);

let currentSortOrder = 'created_date';//default sort order

// Add status priority mapping (higher number = higher priority)
const STATUS_PRIORITY = {
  1: 4, // In Progress - highest priority
  0: 3, // Pending
  2: 2, // On Hold
  3: 1, // Completed
  4: 0  // Cancelled - lowest priority
};

function sortTasks(tasks, sortOrder) {
  return [...tasks].sort((a, b) => {
    switch (sortOrder) {
      case 'priority': return b.priority - a.priority;
      case 'due_date':
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date) - new Date(b.due_date);
      case 'status': return STATUS_PRIORITY[b.status] - STATUS_PRIORITY[a.status];
      case 'name': return a.name.localeCompare(b.name);
      default: return new Date(b.created_date) - new Date(a.created_date);
    }
  });
}

async function displayTasks(tasks) {
  const sortedTasks = sortTasks(tasks, currentSortOrder);
  const fragment = document.createDocumentFragment();
  taskList.innerHTML = '';
  sortedTasks.forEach(task => {
    const li = createTaskListItem(task);
    fragment.appendChild(li);
  });
  taskList.appendChild(fragment);
}

// Fetch tasks when the page loads
async function fetchTasks() {
  try {
    const response = await fetch('/api/tasks');
    if (!response.ok) throw new Error(`Error: ${response.status}`);
    const tasks = await response.json();
    if (tasks.offline) throw new Error('Offline mode');
    requestAnimationFrame(() => {
      displayTasks(tasks.data);
    });
    await syncTasksWithDB(tasks.data);
  } catch (error) {
    //displayTasks([{"id":1,"name":"ERROR 1","description":"Description 1","due_date":"2021-08-01T00:00:00.000Z","status":0,"priority":0,"created_date":"2021-07-31T00:00:00.000Z"}]);
    console.error('Error fetching tasks (offline?):', error);
    const tasks = await getAllTasks();
        requestAnimationFrame(() => {
            displayTasks(tasks);
        });
  }
}

async function initializePage() {
  try {
    // Show loading state
    document.getElementById('dashboard-content')?.classList.add('loading');

    await fetchTasks();
  } catch (error) {
    throw error; // Propagate to main error handler
  } finally {
    // Remove loading state
    document.getElementById('dashboard-content')?.classList.remove('loading');
  }
}

// Populate the Task Details Section with data from the selected task
async function handleTaskClick(event) {
  const widgetItem = event.target.closest('.widget-item');
  if (!widgetItem) return;
  taskDetailsOverlay.style.display = 'none';
  document.querySelectorAll('.widget-item.hover').forEach(item => {
    if (item !== widgetItem) {
      item.classList.remove('hover');
    }
  });
  widgetItem.classList.add('hover');
  selectedTaskId = widgetItem.dataset.taskId;
  await loadTaskDetails(selectedTaskId);
}

async function loadTaskDetails(taskId) {
  const task = await getTaskData(taskId);
  if (task) {
    taskNameElement.value = sanitiseInput(task.name);
    taskDescriptionTextarea.value = sanitiseInput(task.description);
    if (task.due_date) {
      dueDateInput.value = new Date(task.due_date).toISOString().slice(0, 10);
    } else dueDateInput.value = null
    statusSelect.value = task.status;
    prioritySelect.value = task.priority;
  }
}

function handleTaskModification() {
  if (!taskModified) taskModified = true;
}

async function handleDocumentClick(event) {
  const deleteButton = event.target.closest('.widget-delete');
  const clickedTask = event.target.closest('.widget-item');

  // Handle delete button click separately
  if (deleteButton) {
    // If deleting currently selected task, clear the details panel
    if (clickedTask?.dataset.taskId === selectedTaskId) {
      taskDetailsOverlay.style.display = 'flex';
      selectedTaskId = null;
      taskModified = false;
    }
    return; // Let the delete button's own event handler handle the deletion
  }

  if (!taskDetails.contains(event.target)) {
    // Save changes if there are modifications
    if (taskModified) {
      await saveTaskDetails();
      taskModified = false;
      modifiedTaskIds.push(selectedTaskId);
    }

    // Handle task selection
    await handleTaskClick(event);
  }
}

let saveQueue = Promise.resolve(); // Initialize empty promise chain

// Track modified tasks
let modifiedTasks = new Set();

// Add this function near the top with other utility functions
function isValidDate(dateString) {
  if (!dateString) return false;

  const [year, month, day] = dateString.split('-').map(Number);

  // Create date with the parsed values
  const date = new Date(year, month - 1, day);

  // Check if the date is valid and matches input exactly
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
}

// Define the saveTaskDetails function
async function saveTaskDetails() {
  saveQueue = saveQueue.then(async () => {
    try {
      const updates = {};

      if (taskNameElement.value.trim()) updates.name = sanitiseInput(taskNameElement.value.trim());
      if (taskDescriptionTextarea.value.trim()) updates.description = sanitiseInput(taskDescriptionTextarea.value.trim());
      // Check input validity state before processing date
      if (!dueDateInput.validity.valid) {
        toast.warning('Due date not updated (Incorrect date)');
      }
      else if (dueDateInput.value) {
        updates.due_date = new Date(dueDateInput.value).toISOString();
      }
      if (statusSelect.value) updates.status = parseInt(statusSelect.value, 10);
      if (prioritySelect.value) updates.priority = parseInt(prioritySelect.value, 10);

      // Filter out undefined values
      const filteredUpdates = Object.fromEntries(
        Object.entries(updates).filter(([_, v]) => v !== undefined)
      );

      if (Object.keys(filteredUpdates).length > 0) {
        if (!navigator.onLine) {
          // Mark task as modified locally
          modifiedTasks.add(selectedTaskId);
          // Store local version
          await storeLocalVersion(selectedTaskId, updates);
          return;
        }
        // Update local DB first
        await updateTaskFields(selectedTaskId, filteredUpdates);

        // Then sync with server
        const response = await fetch('/api/tasks', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ updates: filteredUpdates, taskId: selectedTaskId })
        });

        if (!response.ok) throw new Error('Failed to update task');
        toast.success('Task updated successfully');
        // Refresh display only after successful save
        await displayTasks(await getAllTasks());
      }
    } catch (error) {
      console.error('Error saving task:', error);
      toast.error('Failed to save changes. Please try again.');
    } finally {
      taskModified = false;
    }
  });
  return saveQueue;
}

function handleBeforeUnload(event) {
  if (taskModified) {
    event.preventDefault();
    return 'You have unsaved changes. Are you sure you want to leave this page?';
  }
}

// Add conflict detection when coming online
window.addEventListener('online', async () => {
  const modifiedTasks = await getModifiedTasks();
  if (modifiedTasks.length > 0) {
    showConflictDialog(modifiedTasks);
  }
});

// Show conflict resolution dialog
function showConflictDialog(tasks) {
  const dialog = document.createElement('div');
  dialog.className = 'conflict-dialog';
  dialog.innerHTML = `
        <h3>Changes made while offline</h3>
        <p>Choose which version to keep:</p>
        <div class="task-conflicts"></div>
    `;

  tasks.forEach(task => {
    const conflictItem = document.createElement('div');
    conflictItem.innerHTML = `
            <h4>Task: ${task.data.name}</h4>
            <button onclick="keepLocal(${task.id})">Keep Local Version</button>
            <button onclick="keepServer(${task.id})">Keep Server Version</button>
            <button onclick="merge(${task.id})">Merge Changes</button>
        `;
    dialog.querySelector('.task-conflicts').appendChild(conflictItem);
  });

  document.body.appendChild(dialog);
};

// Show conflict dialog when back online
window.addEventListener('online', async () => {
  if (modifiedTasks.size > 0) {
    const dialog = document.createElement('div');
    dialog.className = 'conflict-dialog';
    dialog.innerHTML = `
            <div class="dialog-content">
                <h3>Some tasks were modified offline</h3>
                <button onclick="syncAllTasks()">Use Server Version</button>
                <button onclick="keepLocalChanges()">Keep My Changes</button>
            </div>
        `;
    document.body.appendChild(dialog);
  }
});